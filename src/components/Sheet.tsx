import { useEffect, useRef, type ReactNode } from 'react'
import { lockScroll } from '../lib/scroll'

type Props = { open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode; exit?: number }

/** Native modal dialog: focus trap, Escape and inert page come from the browser. */
export function Sheet({ open, onClose, label, className, children, exit = 260 }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = useRef(onClose)
  useEffect(() => void (close.current = onClose), [onClose])
  useEffect(() => {
    const d = ref.current!
    if (!open || d.open) return
    d.showModal()
    lockScroll(true)
    requestAnimationFrame(() => d.classList.add('in'))
    return () => {
      d.classList.remove('in')
      lockScroll(false)
      const still = document.documentElement.classList.contains('still')
      window.setTimeout(() => d.close(), still ? 0 : exit)
    }
  }, [open, exit])
  // On phones a sheet comes up from the bottom, and its top edge can be pulled down to close it.
  useEffect(() => {
    const d = ref.current!
    let from: { y: number; t: number } | null = null
    let y = 0
    const down = (e: PointerEvent) => {
      const el = e.target as Element
      if (innerWidth >= 900 || !el.closest('.drawer-head') || el.closest('button,a')) return
      from = { y: e.clientY, t: e.timeStamp }
      y = 0
      d.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!from) return
      y = Math.max(0, e.clientY - from.y)
      d.style.transition = 'none'
      d.style.translate = `0 ${y}px`
    }
    const up = (e: PointerEvent) => {
      if (!from) return
      const fast = y / Math.max(1, e.timeStamp - from.t) > 0.5 && y > 30
      from = null
      d.style.transition = d.style.translate = ''
      if (e.type === 'pointerup' && (y > 120 || fast)) close.current()
    }
    d.addEventListener('pointerdown', down)
    d.addEventListener('pointermove', move)
    d.addEventListener('pointerup', up)
    d.addEventListener('pointercancel', up)
    return () => {
      d.removeEventListener('pointerdown', down)
      d.removeEventListener('pointermove', move)
      d.removeEventListener('pointerup', up)
      d.removeEventListener('pointercancel', up)
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={`sheet ${className ?? ''}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {children}
    </dialog>
  )
}
