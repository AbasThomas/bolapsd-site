/**
 * The polo, sewn. The real detail photograph is split into bare cloth and embroidery on the graphics
 * card: thread that has not been sewn yet is replaced by the cloth around it. A torch rakes across
 * the surface, so every stitch throws its own light.
 */
import { Adapt } from './adapt'
import { cutout } from './cutout'

export type Box = [number, number, number, number]
/* Measured on the photograph (4000 x 6000), as parts of its width and height. */
export const sewn: { box: Box; rows: number }[] = [
  { box: [0.695, 0.205, 1, 0.452], rows: 22 }, // the rider
  { box: [0.19, 0.372, 0.532, 0.621], rows: 30 }, // the crest
  { box: [0.27, 0.42, 1, 0.862], rows: 54 }, // the line
]

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D photo,bare;uniform vec2 res,off,texel,torch;uniform float size,time,flood,lit;uniform vec3 done;uniform vec4 b0,b1,b2;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float lum(vec2 u){vec3 c=texture2D(photo,u).rgb;return dot(c,vec3(.45,.4,.15));}
float thread(vec2 u){vec3 c=texture2D(photo,u).rgb;return 1.-smoothstep(.46,.66,c.r-max(c.g,c.b));}
bool in4(vec2 u,vec4 b){return u.x>b.x&&u.x<b.z&&u.y>b.y&&u.y<b.w;}
// how far along its sewing this point is: columns, up one and down the next
float when(vec2 u,vec4 b,float n){vec2 k=(u-b.xy)/(b.zw-b.xy);float c=k.x*n;float i=floor(c);float y=mod(i,2.)<1.?k.y:1.-k.y;return (i+y)/n;}
void main(){
 vec2 u=(v*res-off)/vec2(size,size*1.5);
 // the cloth breathes
 float w1=sin(u.x*7.+u.y*4.+time*.55),w2=sin(u.x*3.-u.y*9.-time*.4);
 u+=vec2(w1,w2)*.0009;
 vec4 t=texture2D(photo,u);vec3 c=t.rgb;float a=t.a;
 if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)a=0.;
 float gone=0.,front=0.;
 bool line=u.y>.418&&(u.x>.9||u.y>.452);
 float d=2.,k=0.;
 bool patch=u.x>.532&&u.x<.75&&u.y>.385&&u.y<.512; // the black placket patch is part of the cloth, not thread
 if(patch){}
 else if(in4(u,b0)&&!line){k=when(u,b0,22.);d=done.x;}
 else if(in4(u,b1)){k=when(u,b1,30.);d=done.y;}
 else if(in4(u,b2)&&line){k=when(u,b2,54.);d=done.z;}
 if(d<1.&&k>d){
  float m=thread(u);vec2 r=vec2(.0032,.0022);
  m=max(m,max(max(thread(u+r*vec2(1.,0.)),thread(u-r*vec2(1.,0.))),max(thread(u+r*vec2(0.,1.)),thread(u-r*vec2(0.,1.)))));
  m=max(m,max(max(thread(u+r*.8),thread(u-r*.8)),max(thread(u+r*vec2(.8,-.8)),thread(u-r*vec2(.8,-.8)))));
  m=max(m,max(thread(u+r*vec2(2.,0.)),thread(u-r*vec2(2.,0.))));
  gone=smoothstep(.02,.22,m);
  // weave borrowed from an empty part of the same shirt
  vec2 q=vec2(.56,.875)+abs(mod(u*vec2(1.,1.),.16)-.08);
  vec3 weave=texture2D(photo,q).rgb/max(vec3(.02),texture2D(bare,q).rgb);
  c=mix(c,texture2D(bare,u).rgb*clamp(weave,.75,1.3),gone);
 }
 // relief from the photograph itself, lit by the torch
 vec2 e=texel*1.6;
 vec2 g=vec2(lum(u+vec2(e.x,0.))-lum(u-vec2(e.x,0.)),lum(u+vec2(0.,e.y))-lum(u-vec2(0.,e.y)))*(1.-gone);
 g+=vec2(cos(u.x*7.+u.y*4.+time*.55),cos(u.x*3.-u.y*9.-time*.4))*.018;
 vec2 px=v*res;vec2 to=(torch-px)/res.y;float far=length(to);
 vec3 L=normalize(vec3(to,.34));vec3 n=normalize(vec3(-g*2.6,1.));
 float dif=max(0.,dot(n,L));
 float spec=pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),36.);
 float fall=exp(-far*far*2.4);
 float room=mix(.13,.92,flood);
 vec3 col=c*(room+dif*fall*mix(1.35,.4,flood))+vec3(1.,.93,.88)*spec*fall*mix(.13,.05,flood)*(.35+lum(u));
 col*=a*lit;
 col+=(h(px+fract(time)*71.)-.5)*.02*a;
 gl_FragColor=vec4(col,a);}`

/** The photograph with its thread taken out and the holes closed with the red around them. */
function strip(src: HTMLCanvasElement) {
  const W = 160
  const H = 240
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(src, 0, 0, W, H)
  const d = g.getImageData(0, 0, W, H)
  const n = W * H
  // Colour and weight; only clean red cloth has weight.
  let f = [0, 1, 2, 3].map(() => new Float32Array(n))
  for (let i = 0; i < n; i++) {
    const [r, gr, b, a] = [d.data[i * 4], d.data[i * 4 + 1], d.data[i * 4 + 2], d.data[i * 4 + 3]]
    const ok = a > 200 && r - Math.max(gr, b) > 135 ? 1 : 0
    f[0][i] = r * ok
    f[1][i] = gr * ok
    f[2][i] = b * ok
    f[3][i] = ok
  }
  const out = new Float32Array(n * 3)
  const set = new Uint8Array(n)
  for (let pass = 0; pass < 14; pass++) {
    for (let i = 0; i < n; i++)
      if (!set[i] && f[3][i] > (pass ? 0.12 : 0.3)) {
        for (let k = 0; k < 3; k++) out[i * 3 + k] = f[k][i] / f[3][i]
        set[i] = 1
      }
    f = f.map((x) => {
      let s = x
      for (const step of [1, W]) {
        const o = new Float32Array(n)
        for (let i = 0; i < n; i++) {
          let sum = 0
          for (let j = -2; j <= 2; j++) sum += s[Math.max(0, Math.min(n - 1, i + j * step))]
          o[i] = sum / 5
        }
        s = o
      }
      return s
    })
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) d.data[i * 4 + k] = set[i] ? out[i * 3 + k] : [196, 4, 20][k]
    d.data[i * 4 + 3] = 255
  }
  g.putImageData(d, 0, 0)
  // Once more, softly, so no edge of a filled hole can be seen.
  const e = document.createElement('canvas')
  e.width = 80
  e.height = 120
  const q = e.getContext('2d')!
  q.imageSmoothingQuality = 'high'
  q.drawImage(c, 0, 0, 80, 120)
  return e
}

export class Sew {
  s = { x: 0.5, y: 0.45, z: 1, flood: 0, lit: 1, a: 0, b: 0, c: 0, tx: 0.5, ty: 0.42 }
  time = 0
  private adapt = new Adapt(1.5)
  /** Where the needle is, in CSS pixels, after a draw. Null when nothing is being sewn. */
  needle: { x: number; y: number } | null = null
  private loc: Record<string, WebGLUniformLocation | null> = {}
  private tex: WebGLTexture[] = []
  private cv: HTMLCanvasElement
  private gl: WebGLRenderingContext

  static async create(cv: HTMLCanvasElement, width: number, alive: () => boolean) {
    const photo = await cutout('redD', width)
    if (!alive()) return null
    const gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' })
    if (!gl || gl.isContextLost()) throw new Error('WebGL is not available')
    return new Sew(cv, gl, photo)
  }
  private constructor(cv: HTMLCanvasElement, gl: WebGLRenderingContext, photo: HTMLCanvasElement) {
    this.cv = cv
    this.gl = gl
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
    for (const u of 'photo bare res off texel torch size time flood lit done b0 b1 b2'.split(' ')) this.loc[u] = gl.getUniformLocation(p, u)
    ;[photo, strip(photo)].forEach((src, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      const t = gl.createTexture()!
      this.tex.push(t)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.uniform1i(this.loc[i ? 'bare' : 'photo'], i)
    })
    gl.uniform2f(this.loc.texel, 1 / photo.width, 1 / photo.height)
    sewn.forEach((r, i) => gl.uniform4f(this.loc['b' + i], ...r.box))
  }
  /** Placement of the photograph for the current camera, in CSS pixels. */
  frame() {
    const { s, cv } = this
    const w = cv.clientWidth
    const h = cv.clientHeight
    const size = Math.max(w, h * 0.72) * s.z
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
    return { w, h, size, x: clamp(w / 2 - s.x * size, w - size, 0), y: clamp(h / 2 - s.y * size * 1.5, h - size * 1.5, 0) }
  }
  draw() {
    const { gl, cv, loc, s } = this
    const f = this.frame()
    if (!f.w) return
    const dpr = this.adapt.dpr()
    const w = Math.round(f.w * dpr)
    const h = Math.round(f.h * dpr)
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    gl.viewport(0, 0, w, h)
    // Arriving and leaving, only the strip that is on screen is drawn.
    const top = cv.getBoundingClientRect().top
    const [a, b] = [Math.max(0, -top), Math.min(f.h, innerHeight - top)]
    if (b <= a) return
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(0, Math.floor((f.h - b) * dpr), w, Math.ceil((b - a) * dpr))
    const done = [s.a, s.b, s.c]
    const k = done.findIndex((d) => d > 0.001 && d < 0.999)
    this.needle = null
    if (k >= 0) {
      const { box, rows } = sewn[k]
      const c = done[k] * rows
      const i = Math.floor(c)
      const y = i % 2 ? 1 - (c - i) : c - i
      this.needle = { x: f.x + (box[0] + (box[2] - box[0]) * (c / rows)) * f.size, y: f.y + (box[1] + (box[3] - box[1]) * y) * f.size * 1.5 }
    }
    gl.uniform2f(loc.res, w, h)
    gl.uniform2f(loc.off, f.x * dpr, f.y * dpr)
    gl.uniform1f(loc.size, f.size * dpr)
    gl.uniform2f(loc.torch, s.tx * w, s.ty * h)
    gl.uniform1f(loc.time, this.time)
    gl.uniform1f(loc.flood, s.flood)
    gl.uniform1f(loc.lit, s.lit)
    gl.uniform3f(loc.done, s.a, s.b, s.c)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  destroy() {
    this.tex.forEach((t) => this.gl.deleteTexture(t))
  }
}
