import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getAsset, mediaUrl, type AssetId } from '../data/assets'
import { cutout } from '../lib/cutout'

type ImgProps = {
  id: AssetId
  sizes?: string
  className?: string
  style?: CSSProperties
  eager?: boolean
  alt?: string
  max?: number
}

/** Responsive photograph. If the file cannot load, its description takes its place. */
export function Img({ id, sizes = '100vw', className, style, eager, alt, max = 2000 }: ImgProps) {
  const a = getAsset(id)
  const [failed, setFailed] = useState(false)
  const widths = [320, 480, 720, 1000, 1400, 2000].filter((w) => w <= max)
  if (failed)
    return (
      <span className={`img-off ${className ?? ''}`} style={{ aspectRatio: a.ratio, ...style }} role="img" aria-label={alt ?? a.alt}>
        <span>{alt ?? a.alt}</span>
      </span>
    )
  return (
    <img
      className={className}
      style={{ aspectRatio: a.ratio, ...style }}
      src={mediaUrl(id, 720)}
      srcSet={widths.map((w) => `${mediaUrl(id, w)} ${w}w`).join(', ')}
      sizes={sizes}
      alt={alt ?? a.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}

/** Garment without its studio background. Falls back to the photograph, multiplied onto the ground. */
export function Cutout({ id, width = 640, className, alt }: { id: AssetId; width?: number; className?: string; alt?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'wait' | 'ready' | 'photo' | 'off'>('wait')
  const a = getAsset(id)
  useEffect(() => {
    const cv = ref.current!
    let live = true
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        cutout(id, width)
          .then((c) => {
            if (!live) return
            cv.width = c.width
            cv.height = c.height
            cv.getContext('2d')!.drawImage(c, 0, 0)
            setState(c.dataset.photo ? 'photo' : 'ready')
          })
          .catch(() => live && setState('off'))
      },
      { rootMargin: '900px' },
    )
    io.observe(cv)
    return () => {
      live = false
      io.disconnect()
    }
  }, [id, width])
  return (
    <span className={`cutout ${className ?? ''}`} style={{ aspectRatio: a.ratio }} data-state={state}>
      {alt === '' ? <canvas ref={ref} aria-hidden="true" /> : <canvas ref={ref} role="img" aria-label={alt ?? a.alt} />}
      {state === 'off' && <Img id={id} sizes="50vw" alt="" />}
    </span>
  )
}
