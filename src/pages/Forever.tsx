import { useRef, useState } from 'react'
import { useSeo } from '../lib/seo'
import { mediaUrl, type AssetId } from '../data/assets'
import { films, INSTAGRAM, moments, press } from '../data/story'
import { LAMP, attr } from '../lib/light'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { usePrefs } from '../lib/prefs'
import { Cutout, Img } from '../components/Media'
import { Film } from '../components/Film'

const lamps = [LAMP.white, LAMP.white, LAMP.orange, LAMP.red, LAMP.rose, LAMP.red]
const stills: AssetId[] = ['redF', 'poster2024', 'boxes', 'poster2025', 'pinkF', 'poster2026']

export default function Forever() {
  const root = useRef<HTMLElement>(null)
  const [at, setAt] = useState(0)
  const { still } = usePrefs()
  useSeo('Forever | bolapsd', 'The story of BOLAPSD: how the label started, the Basement parties, films and press.', mediaUrl('crowd', 1200))

  useGSAP(
    () => {
      // On phones the picture sits above the words, so the change waits until its words are on screen.
      const line = innerWidth < 900 ? '48%' : '55%'
      gsap.utils.toArray<HTMLElement>('.moment', root.current).forEach((m, i) =>
        ScrollTrigger.create({ trigger: m, start: `top ${line}`, end: `bottom ${line}`, onToggle: (s) => s.isActive && setAt(i) }),
      )
      if (still) return
      gsap.fromTo('.ever-crowd', { scale: 1.02 }, { scale: 1.5, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.ever-top', start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.ever-top h1', { yPercent: -60, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.ever-top', start: '20% top', end: '75% top', scrub: true } })
      gsap.fromTo('.ever-hand img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.ever-hand', start: 'top bottom', end: 'bottom bottom', scrub: true } })
    },
    { scope: root, dependencies: [still], revertOnUpdate: true },
  )

  return (
    <main id="main" className="ever" ref={root}>
      <section className="ever-top" data-light={attr(LAMP.white)}>
        <Img id="crowd" eager className="ever-crowd" />
        <h1 data-lit>
          This life I live
          <br />
          is forever
        </h1>
      </section>

      <section className="ever-open" data-light={attr(LAMP.red)}>
        <p data-lit>He made beats and album artwork before he made clothes. He still plans a drop like a record.</p>
        <small data-lit>BOLAPSD is Adebola Olaniyan’s label, made in Lagos since 2023.</small>
      </section>

      <section className="time" aria-label="Timeline">
        <div className="time-screen" aria-hidden="true">
          {stills.map((id, i) => (
            <Cutout key={id} id={id} width={1000} className={i === at ? 'on' : ''} alt="" />
          ))}
        </div>
        <ol>
          {moments.map((m, i) => (
            <li key={m.when + m.title} className="moment" data-on={i === at} data-light={attr(lamps[i])} data-power="1.3">
              <time>{m.when}</time>
              <h2>{m.title}</h2>
              <p>{m.text}</p>
              <a className="link" href={m.source.url} target="_blank" rel="noreferrer">
                {m.source.label}
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="ever-films" data-light={attr(LAMP.red)} aria-label="Films">
        {films.map((f) => (
          <Film key={f.id} film={f} />
        ))}
      </section>

      <section className="ever-hand" data-light={attr(LAMP.orange)}>
        <Img id="trophy" />
        <div>
          <h2 data-lit>Built by hand</h2>
          <p data-lit>Every Chopper Belt is airbrushed by ThatBoyPNG, so no two match. For the last Basement the team built the emblem at stage size.</p>
          <a className="btn" href={INSTAGRAM} target="_blank" rel="noreferrer">
            See more on Instagram
          </a>
        </div>
      </section>

      <section className="press" data-light={attr(LAMP.white)} data-power="0.8" aria-labelledby="press-h">
        <h2 id="press-h" data-lit>
          Written about
        </h2>
        <ul>
          {press.map((p) => (
            <li key={p.url}>
              <a href={p.url} target="_blank" rel="noreferrer">
                <b>{p.title}</b>
                <span>{p.outlet}</span>
                <span>{p.date}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
