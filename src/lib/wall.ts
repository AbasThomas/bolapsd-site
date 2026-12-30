/**
 * A dark wall, a stencil taped to it and a can of paint. Paint is collected on a plain canvas and
 * lit here as if it were wet: it has thickness, shine and drips. The stencil is one sheet that can be
 * peeled off from its corner; what went through the holes stays on the wall.
 */
import { Adapt } from './adapt'
import { loadImage } from './cutout'
import { mediaUrl } from '../data/assets'
import type { RGB } from './light'

export type Shape = 'bird' | 'wordmark'

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D under,over,sheet;uniform vec2 res,light;uniform vec4 card;uniform float peel,lit,here,glow;uniform vec3 lamp;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float rough(vec2 p){return n(p*.011)*.5+n(p*.045)*.28+n(p*.19)*.22;}
vec4 board(vec2 p){vec2 q=(p-card.xy)/card.zw;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);return texture2D(sheet,q);}
// one coat of paint over whatever is below it
vec3 coat(vec3 c,sampler2D t,vec2 p,vec3 L,float on){
 vec2 u=p/res;vec4 a=texture2D(t,u);float k=smoothstep(.02,.62,a.a)*on;if(k<.004)return c;
 vec2 e=1.6/res;
 vec2 g=vec2(texture2D(t,u+vec2(e.x,0.)).a-texture2D(t,u-vec2(e.x,0.)).a,texture2D(t,u+vec2(0.,e.y)).a-texture2D(t,u-vec2(0.,e.y)).a);
 float grain=n(p*.9)-.5;
 vec3 N=normalize(vec3(-g*2.2-vec2(grain*.10,(n(p*.9+7.)-.5)*.10),1.));
 float d=max(0.,dot(N,L));float s=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),46.);
 vec3 ink=a.rgb*(.5+.46*d)+vec3(1.,.97,.93)*s*.34*smoothstep(.35,.95,a.a);
 return mix(c,ink,k);}
void main(){
 vec2 px=v*res;
 float far=length((light-px)/res.y);float fall=exp(-far*far*3.2)*here;
 vec3 L=normalize(vec3((light-px)/res.y,.42));
 float r0=rough(px);vec2 bump=vec2(rough(px+vec2(2.,0.))-r0,rough(px+vec2(0.,2.))-r0);
 float d=max(0.,dot(normalize(vec3(-bump*5.,1.)),L));
 vec3 wall=vec3(.105,.1,.1)*(.65+.7*r0);
 vec3 c=wall*(.5+d*fall*2.1);
 c+=lamp*wall*5.5*pow(v.y,2.2)*(1.+glow);
 c+=lamp*fall*.05;
 // what reached the wall: everything beside the sheet, and what went through its holes
 float cover=board(px).a;
 c=coat(c,under,px,L,1.-cover);
 c=coat(c,over,px,L,1.);
 if(peel<.999){
  // the sheet rolls up from its lower right corner
  vec2 m=vec2(.86,.51);float hi=dot(card.xy+card.zw,m),lo=dot(card.xy,m);float r=card.z*.075;
  float D=hi-lo;float line=mix(hi+r*.2,lo-D*1.15,peel);
  float x=dot(px,m)-line;
  vec2 flat_=px;float up=0.;bool any=true;
  if(x>0.){if(x<r){float t=asin(x/r);flat_=px+m*(r*t-x);up=t;}else any=false;}
  // shadow it throws on the wall
  vec2 off=normalize(px-light+.01)*(5.+18.*smoothstep(-r*3.,r,x)*step(.001,peel));
  float sh=board(px-off).a*(any?1.:0.);
  float roll=peel>0.?exp(-max(0.,x-r*.6)/(r*.7))*step(0.,x)*.55:0.;
  // the roll only darkens the wall right behind itself
  vec2 k=(px-m*x-card.xy)/card.zw;vec2 inside=smoothstep(vec2(-.06),vec2(.03),k)*smoothstep(vec2(1.06),vec2(.97),k);
  c*=1.-max(sh*.62*(1.-cover),roll*inside.x*inside.y);
  if(any){
   vec4 b=board(flat_);
   if(b.a>.01){
    vec3 q=b.rgb*(.34+d*fall*1.15+.12*n(px*.5))+lamp*b.rgb*.55*pow(v.y,2.);
    q=coat(q,under,flat_,L,1.);
    vec2 E=vec2(1.5,1.5);float rim=board(flat_-E).a-board(flat_+E).a;q+=rim*.10*fall;
    q*=1.-.55*sin(up);
    c=mix(c,q,b.a);
   }
  }
  if(peel>0.&&x<r){
   float s=x>0.?r*(3.14159-asin(x/r)):3.14159*r-x;
   vec2 p2=px+m*(s-x);vec4 b=board(p2);
   if(b.a>.01){
    float t=x>0.?cos(asin(x/r)):1.;
    vec3 q=vec3(.52,.5,.48)*(.35+.6*t+.12*n(p2*.4));q+=lamp*.12;
    c*=1.-.35*b.a;c=mix(c,q,b.a);
   }
  }
 }
 c*=1.-.55*pow(length((v-.5)*vec2(1.,.9)),2.2);
 c+=(h(px)-.5)*.018;
 gl_FragColor=vec4(c*lit,1.);}`

type Drip = { x: number; y: number; end: number; w: number; v: number; c: string; on: number }

export class Wall {
  s = { peel: 0, lit: 0, lx: 0, ly: 0, here: 0.8, glow: 0 }
  lamp: RGB
  /** The sheet's place in CSS pixels. */
  card = { x: 0, y: 0, w: 0, h: 0 }
  marked = false
  private cv: HTMLCanvasElement
  private gl: WebGLRenderingContext
  private loc: Record<string, WebGLUniformLocation | null> = {}
  private tex: WebGLTexture[] = []
  private coats: HTMLCanvasElement[]
  private g: CanvasRenderingContext2D[]
  private dirty = [true, true]
  private marks: Record<Shape, HTMLImageElement>
  private shape: Shape = 'bird'
  private drips: Drip[] = []
  private wet = 0
  private sprites = new Map<string, HTMLCanvasElement>()
  private k = 1
  private adapt = new Adapt(1.5)

  static async create(cv: HTMLCanvasElement, lamp: RGB, alive: () => boolean) {
    const [bird, wordmark] = await Promise.all([loadImage(mediaUrl('bird', 1000)), loadImage(mediaUrl('wordmark', 1600))])
    if (!alive()) return null
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false })
    if (!gl || gl.isContextLost()) throw new Error('WebGL is not available')
    return new Wall(cv, gl, { bird, wordmark }, lamp)
  }
  private constructor(cv: HTMLCanvasElement, gl: WebGLRenderingContext, marks: Record<Shape, HTMLImageElement>, lamp: RGB) {
    this.cv = cv
    this.gl = gl
    this.marks = marks
    this.lamp = lamp
    const sh = (t: number, src: string) => {
      const s = gl.createShader(t)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
      return s
    }
    const p = gl.createProgram()!
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(p)
    gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(p, 'p')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    for (const u of 'under over sheet res light card peel lit here glow lamp'.split(' ')) this.loc[u] = gl.getUniformLocation(p, u)
    ;['under', 'over', 'sheet'].forEach((name, i) => {
      const t = gl.createTexture()!
      this.tex.push(t)
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.uniform1i(this.loc[name], i)
    })
    this.coats = [document.createElement('canvas'), document.createElement('canvas')]
    this.g = this.coats.map((c) => c.getContext('2d')!)
    this.resize()
  }

  /** Measures the wall again. Paint already on it is kept. */
  resize() {
    const w = this.cv.clientWidth
    const h = this.cv.clientHeight
    if (!w || !h) return
    this.k = Math.min(devicePixelRatio || 1, w > 900 ? 1 : 1.5)
    const [cw, ch] = [Math.round(w * this.k), Math.round(h * this.k)]
    this.coats.forEach((c, i) => {
      if (c.width === cw && c.height === ch) return
      const keep = document.createElement('canvas')
      keep.width = c.width
      keep.height = c.height
      keep.getContext('2d')!.drawImage(c, 0, 0)
      c.width = cw
      c.height = ch
      if (this.marked) this.g[i].drawImage(keep, 0, 0, cw, ch)
      this.dirty[i] = true
    })
    const tall = w < h
    const hit = tall ? this.cv.parentElement?.querySelector<HTMLElement>('.wall-hit') : null
    const wide = this.shape === 'wordmark'
    const cw2 = tall ? hit?.offsetWidth || w * (wide ? 0.94 : 0.86) : wide ? Math.min(w * 0.6, h * 1.3) : Math.min(h * 0.76, w * 0.52)
    const ch2 = wide ? cw2 * 0.5 : cw2
    this.card = { w: cw2, h: ch2, x: tall ? (w - cw2) / 2 : w * (wide ? 0.655 : 0.655) - cw2 / 2, y: (hit ? hit.offsetTop : h * 0.47) - ch2 / 2 }
    if (!this.s.lx) Object.assign(this.s, { lx: this.card.x + cw2 / 2, ly: this.card.y + ch2 / 2 })
    this.cut()
  }
  /** The sheet: grey board, the mark cut out of it, red tape at the corners. */
  private cut() {
    const { card, gl } = this
    const q = Math.min(devicePixelRatio || 1, 1.5)
    const c = document.createElement('canvas')
    const [W, H] = [Math.round(card.w * q), Math.round(card.h * q)]
    c.width = W
    c.height = H
    const g = c.getContext('2d')!
    const m = W * 0.035
    g.fillStyle = '#a29d96'
    g.fillRect(m, m, W - 2 * m, H - 2 * m)
    g.fillStyle = 'rgb(0 0 0 / .05)'
    for (let i = 0; i < 260; i++) g.fillRect(m, m + ((H - 2 * m) * i) / 260, W - 2 * m, Math.random() * 1.6)
    // Punch the mark through.
    const img = this.marks[this.shape]
    const s = Math.min((W * 0.76) / img.naturalWidth, (H * 0.76) / img.naturalHeight)
    g.globalCompositeOperation = 'destination-out'
    g.drawImage(img, (W - img.naturalWidth * s) / 2, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s)
    g.globalCompositeOperation = 'source-over'
    if (this.shape === 'bird') {
      // Nobody cuts the small registered mark into a stencil.
      const [iw, ih] = [img.naturalWidth * s, img.naturalHeight * s]
      g.fillStyle = '#a29d96'
      g.beginPath()
      g.arc((W - iw) / 2 + iw * 0.812, (H - ih) / 2 + ih * 0.35, iw * 0.064, 0, 7)
      g.fill()
    }
    const L = W * 0.17
    const T = W * 0.045
    ;[
      [m * 1.5, m * 1.5, -0.78],
      [W - m * 1.5, m * 1.5, 0.78],
      [m * 1.5, H - m * 1.5, 0.78],
      [W - m * 1.5, H - m * 1.5, -0.78],
    ].forEach(([x, y, r]) => {
      g.save()
      g.translate(x, y)
      g.rotate(r)
      g.fillStyle = '#d01522'
      g.fillRect(-L / 2, -T / 2, L, T)
      g.fillStyle = 'rgb(255 255 255 / .12)'
      g.fillRect(-L / 2, -T / 2, L, T * 0.18)
      g.restore()
    })
    gl.activeTexture(gl.TEXTURE2)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
  }
  use(shape: Shape) {
    this.shape = shape
    this.clean()
    this.resize()
  }
  clean() {
    this.g.forEach((g, i) => {
      g.clearRect(0, 0, this.coats[i].width, this.coats[i].height)
      this.dirty[i] = true
    })
    this.drips = []
    this.marked = false
    this.s.peel = 0
  }

  private puff(colour: string) {
    let s = this.sprites.get(colour)
    if (!s) {
      s = document.createElement('canvas')
      s.width = s.height = 128
      const g = s.getContext('2d')!
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      r.addColorStop(0, colour + 'ff')
      r.addColorStop(0.35, colour + 'a0')
      r.addColorStop(0.7, colour + '26')
      r.addColorStop(1, colour + '00')
      g.fillStyle = r
      g.fillRect(0, 0, 128, 128)
      this.sprites.set(colour, s)
    }
    return s
  }
  /** Paint from one point to the next. Slow hands leave more paint, and too much of it runs. */
  spray(x0: number, y0: number, x1: number, y1: number, colour: string, size: number) {
    const on = this.s.peel > 0.5 ? 1 : 0
    const g = this.g[on]
    const k = this.k
    const len = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(1, Math.ceil(len / (size * 0.14)))
    const sprite = this.puff(colour)
    const each = 0.2 / Math.sqrt(steps)
    for (let i = 1; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps
      const y = y0 + ((y1 - y0) * i) / steps
      g.globalAlpha = Math.max(0.075, each)
      const r = size * (0.94 + Math.random() * 0.12)
      g.drawImage(sprite, (x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k)
      // Spit at the edge of the cone
      g.fillStyle = colour
      for (let j = 0; j < 7; j++) {
        const a = Math.random() * 6.283
        const d = size * (0.35 + Math.random() ** 1.6 * 1.15)
        g.globalAlpha = 0.25 + Math.random() * 0.55
        const q = (0.35 + Math.random() ** 3 * 1.5) * k
        g.fillRect((x + Math.cos(a) * d) * k, (y + Math.sin(a) * d) * k, q, q)
      }
    }
    g.globalAlpha = 1
    this.marked = true
    this.dirty[on] = true
    this.wet = Math.max(0, this.wet + 1 - len / (size * 0.22))
    if (this.wet > 13 && this.drips.length < 26) {
      this.wet = 5
      this.drips.push({ x: x1 + (Math.random() - 0.5) * size * 0.8, y: y1 + size * 0.15, end: y1 + size * (0.9 + Math.random() * 2.3), w: 1.6 + Math.random() * 2.4, v: 60 + Math.random() * 90, c: colour, on })
    }
  }
  /** Lets the drips run. Returns true while something is still moving. */
  run(dt: number) {
    if (!this.drips.length) return false
    const k = this.k
    this.drips = this.drips.filter((d) => {
      const g = this.g[d.on]
      const left = Math.max(0.12, (d.end - d.y) / 90)
      const y = d.y + d.v * dt * Math.min(1, left)
      g.strokeStyle = g.fillStyle = d.c
      g.lineCap = 'round'
      g.lineWidth = d.w * k
      g.beginPath()
      g.moveTo(d.x * k, d.y * k)
      g.lineTo((d.x += (Math.random() - 0.5) * 0.25) * k, y * k)
      g.stroke()
      g.beginPath()
      g.arc(d.x * k, y * k, d.w * 0.78 * k, 0, 7)
      g.fill()
      d.y = y
      this.dirty[d.on] = true
      return d.y < d.end - 2
    })
    return true
  }
  draw() {
    const { gl, cv, loc, s, card } = this
    const cw = cv.clientWidth
    const ch = cv.clientHeight
    if (!cw) return
    const dpr = this.adapt.dpr()
    const w = Math.round(cw * dpr)
    const h = Math.round(ch * dpr)
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    gl.viewport(0, 0, w, h)
    this.coats.forEach((c, i) => {
      if (!this.dirty[i]) return
      this.dirty[i] = false
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
    })
    // Everything in the shader is in CSS pixels.
    gl.uniform2f(loc.res, cw, ch)
    gl.uniform2f(loc.light, s.lx, s.ly)
    gl.uniform4f(loc.card, card.x, card.y, card.w, card.h)
    gl.uniform1f(loc.peel, s.peel)
    gl.uniform1f(loc.lit, s.lit)
    gl.uniform1f(loc.here, s.here)
    gl.uniform1f(loc.glow, s.glow)
    gl.uniform3f(loc.lamp, ...this.lamp)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  /** A picture of the wall around the mark. */
  async picture() {
    Object.assign(this.s, { lit: 1, here: 1 })
    this.draw()
    const { card, cv } = this
    const q = cv.width / cv.clientWidth
    const pad = card.w * 0.12
    const x = Math.max(0, card.x - pad)
    const y = Math.max(0, card.y - pad)
    const w = Math.min(cv.clientWidth, card.x + card.w + pad) - x
    const h = Math.min(cv.clientHeight, card.y + card.h + pad) - y
    const out = document.createElement('canvas')
    out.width = 1200
    out.height = Math.round((1200 * h) / w)
    out.getContext('2d')!.drawImage(cv, x * q, y * q, w * q, h * q, 0, 0, out.width, out.height)
    return new Promise<Blob | null>((res) => out.toBlob(res, 'image/png'))
  }
  destroy() {
    this.tex.forEach((t) => this.gl.deleteTexture(t))
  }
}
