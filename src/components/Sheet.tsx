import { useEffect, useRef, type ReactNode } from 'react'
import { lockScroll } from '../lib/scroll'

type Props = { open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode; exit?: number }

/** Native modal dialog: focus trap, Escape and inert page come from the browser. */
export function Sheet({ open, onClose, label, className, children, exit = 260 }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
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
