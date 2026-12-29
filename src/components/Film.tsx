import { useEffect, useState } from 'react'
import { hush } from '../lib/sound'
import { Img } from './Media'
import type { Film as F } from '../data/story'

/** YouTube loads only after the visitor presses play. */
export function Film({ film }: { film: F }) {
  const [on, setOn] = useState(false)
  // The site's own sound steps back while a film plays.
  useEffect(() => {
    if (!on) return
    hush(true)
    return () => hush(false)
  }, [on])
  return (
    <figure className="film">
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${film.id}?autoplay=1&rel=0`}
          title={film.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setOn(true)} data-tag="Play" aria-label={`Play film: ${film.title}`}>
          <Img id={film.poster} sizes="(min-width: 900px) 50vw, 100vw" max={1400} alt="" />
          <span className="film-play">Play film</span>
        </button>
      )}
      <figcaption>
        <b>{film.title}</b>
        <span>{film.by}</span>
      </figcaption>
    </figure>
  )
}
