import { useEffect } from 'react'
import { official } from './official'

const upsert = (sel: string, make: () => HTMLElement) => {
  let el = document.head.querySelector<HTMLElement>(sel)
  if (!el) {
    el = make()
    document.head.appendChild(el)
  }
  return el
}

export function useSeo(title: string, description: string, image?: string, jsonLd?: object) {
  // Shops and offers are only announced to search engines by the real store.
  const ld = jsonLd && official ? JSON.stringify(jsonLd) : ''
  useEffect(() => {
    document.title = title
    const meta = (attr: 'name' | 'property', key: string, content: string) =>
      upsert(`meta[${attr}="${key}"]`, () => {
        const m = document.createElement('meta')
        m.setAttribute(attr, key)
        return m
      }).setAttribute('content', content)
    meta('name', 'description', description)
    meta('property', 'og:title', title)
    meta('property', 'og:description', description)
    if (image) meta('property', 'og:image', image)
    const s = upsert('script#ld', () => {
      const e = document.createElement('script')
      e.id = 'ld'
      e.setAttribute('type', 'application/ld+json')
      return e
    })
    s.textContent = ld
  }, [title, description, image, ld])
}
