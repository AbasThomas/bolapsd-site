import type { CSSProperties } from 'react'

/** Page title set as wide as the page allows, whatever its length. */
export function Title({ text }: { text: string }) {
  return (
    <h1 className="shop-title" style={{ '--len': text.length } as CSSProperties}>
      {text}
    </h1>
  )
}
