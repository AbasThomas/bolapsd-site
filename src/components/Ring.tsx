import type { ComponentProps } from 'react'

/** Round control cut from the emblem's ring. */
export function Ring({ way, className = '', ...rest }: ComponentProps<'button'> & { way: 'prev' | 'next' }) {
  return (
    <button type="button" className={`ring ${className}`} data-way={way} {...rest}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={way === 'prev' ? 'M14.5 5 7.5 12l7 7' : 'm9.5 5 7 7-7 7'} />
      </svg>
    </button>
  )
}
