import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { gsap } from '../lib/gsap'
import { finePointer, getPrefs, usePrefs } from '../lib/prefs'
import { lamp } from '../lib/sound'
import { LAMP, onLight, onPulse, type RGB } from '../lib/light'

const FRAG = `precision mediump float;uniform vec2 res,ptr;uniform vec3 c;uniform float time,power;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 v=gl_FragCoord.xy/res;float asp=res.x/res.y;
 float floorL=pow(clamp(1.-v.y/.78,0.,1.),1.7);
 float pool=1.-.55*smoothstep(.1,.75,abs(v.x-.5-(ptr.x-.5)*.25));
 float haze=n(vec2(v.x*asp*1.6+time*.05,v.y*2.4-time*.08))*.6+n(vec2(v.x*asp*4.-time*.06,v.y*5.-time*.12))*.4;
 vec2 d=(v-ptr)*vec2(asp,1.);float torch=exp(-dot(d,d)*7.)*.17;
 vec3 col=c*(floorL*pool*(.7+.55*haze)+torch*(.6+.8*haze))*power;
 col+=(h(gl_FragCoord.xy+fract(time)*37.)-.5)*.02;
 gl_FragColor=vec4(col,1.);}`

/**
 * The studio. One light behind the whole app, drawn small and stretched, so it costs almost nothing.
 * A section asks for a lamp with data-light="r g b"; hovering something with data-glow borrows it.
 */
export function Stage() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { still } = usePrefs()
  const { pathname } = useLocation()

  useEffect(() => {
    const cv = ref.current!
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl || gl.isContextLost()) return
    const sh = (t: number, src: string) => {
      const s = gl.createShader(t)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const p = gl.createProgram()!
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'))
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return
    gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(p, 'p')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    const u = (n: string) => gl.getUniformLocation(p, n)
    const loc = { res: u('res'), ptr: u('ptr'), c: u('c'), time: u('time'), power: u('power') }

    const s = { r: 0, g: 0, b: 0, power: 1, x: 0.5, y: 0.35, tx: 0.5, ty: 0.35, kick: 0 }
    let want = ''
    let hover: string | null = null
    let covered = false
    let frame = 0
    let time = 0
    const size = () => {
      cv.width = Math.max(2, Math.round(innerWidth * 0.4))
      cv.height = Math.max(2, Math.round(innerHeight * 0.4))
      gl.viewport(0, 0, cv.width, cv.height)
    }
    const go = (c: RGB, power = 1) => {
      document.documentElement.style.setProperty('--lamp', c.map((v) => Math.round(Math.min(1, v * 1.35) * 255)).join(' '))
      gsap.to(s, { r: c[0], g: c[1], b: c[2], power, duration: getPrefs().still ? 0 : 1.1, ease: 'power2.out', overwrite: 'auto', onUpdate: still ? draw : undefined })
    }
    const scan = () => {
      const mid = innerHeight * 0.55
      let el: HTMLElement | null = null
      document.querySelectorAll<HTMLElement>('[data-light]').forEach((e) => {
        const r = e.getBoundingClientRect()
        if (r.top <= mid && r.bottom > mid) el = e
      })
      const hero = document.querySelector('.film-hero')?.getBoundingClientRect()
      covered = !!hero && hero.bottom >= innerHeight
      const d = (el as HTMLElement | null)?.dataset
      const next = hover ?? d?.light ?? LAMP.red.join(' ')
      const key = next + '|' + (d?.power ?? '')
      if (key === want) return
      if (want && next !== want.split('|')[0] && !hover) lamp(next.split(' ').map(Number))
      want = key
      go(next.split(' ').map(Number) as RGB, Number(d?.power ?? 1))
    }
    const draw = () => {
      gl.uniform2f(loc.res, cv.width, cv.height)
      gl.uniform2f(loc.ptr, s.x, s.y)
      gl.uniform3f(loc.c, s.r, s.g, s.b)
      gl.uniform1f(loc.time, time)
      gl.uniform1f(loc.power, s.power * (1 + s.kick))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const tick = (_: number, dt: number) => {
      frame++
      if (frame % 8 === 0) scan()
      if (covered || frame % 2) return
      time += Math.min(dt * 2, 80) / 1000
      s.kick *= 0.86
      s.x += (s.tx - s.x) * 0.09
      s.y += (s.ty - s.y) * 0.09
      draw()
    }
    const move = (e: PointerEvent) => {
      s.tx = e.clientX / innerWidth
      s.ty = 1 - e.clientY / innerHeight
      const g = (e.target as Element).closest?.<HTMLElement>('[data-glow]')?.dataset.glow ?? null
      if (g !== hover) {
        hover = g
        scan()
      }
    }
    // A scene can set the lamp directly; it holds until the visitor reaches another section.
    onLight((c) => go(c))
    onPulse((v) => void (s.kick = Math.max(s.kick, v)))
    size()
    scan()
    addEventListener('resize', size)
    if (finePointer()) addEventListener('pointermove', move, { passive: true })
    if (still) {
      addEventListener('scroll', scan, { passive: true })
      draw()
    } else gsap.ticker.add(tick)
    return () => {
      removeEventListener('resize', size)
      removeEventListener('pointermove', move)
      removeEventListener('scroll', scan)
      gsap.ticker.remove(tick)
      gsap.killTweensOf(s)
    }
  }, [still])

  // Headings and captions marked data-lit come up out of the dark when they are reached.
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return
          e.target.classList.add('lit')
          io.unobserve(e.target)
        }),
      { rootMargin: '0px 0px -12% 0px' },
    )
    const find = () => document.querySelectorAll('[data-lit]:not(.lit)').forEach((e) => io.observe(e))
    find()
    const mo = new MutationObserver(find)
    mo.observe(document.getElementById('root')!, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [pathname])

  return <canvas ref={ref} className="stage-light" aria-hidden="true" />
}
