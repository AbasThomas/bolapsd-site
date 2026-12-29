/**
 * The opening shot. Raw WebGL, one quad.
 * Backdrop light, wordmark and model are separate layers, so the light can move behind him and the
 * camera can push in. He stands four times in one line-up, once per colour of the polo. Only the
 * cloth and the light differ; he does not.
 */
import { Adapt } from './adapt'
import { loadImage } from './cutout'
import { mediaUrl } from '../data/assets'
import modelUrl from '../media/hero/model.webp'
import shirtUrl from '../media/hero/shirt.webp'

/** Crop of the cut-out inside the original 1638 x 2048 photograph. */
const SRC = { w: 1638, h: 2048, x: 400, y: 320, cw: 840, ch: 1728 }

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D model,shirt,mark;uniform vec2 res,look,photo;uniform float time,scale,lit,body,wordA,wordW,wordY,wordR,push;
uniform vec3 light;uniform vec4 crop;uniform vec4 man[4];uniform vec3 cloth[4];
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 px=v*res;
 // photograph space, 0..1 on its height
 vec2 q=(px-res*vec2(.5,0.))/scale+photo;
 vec2 qb=q+look*.012;
 // backdrop: the original's dark-to-green wall, with slow haze
 float y=clamp((qb.y-.30)/.50,0.,1.); y=pow(y,1.55);
 float haze=n(vec2(qb.x*2.2+time*.05,qb.y*3.-time*.09))*.6+n(vec2(qb.x*5.-time*.07,qb.y*6.-time*.14))*.4;
 float pool=1.-.42*smoothstep(.25,1.15,abs(qb.x-.4+look.x*.12));
 vec3 col=light*y*pool*(.82+.36*haze)*lit;
 // the name stands on the floor, between the front man and the others
 vec2 w=(px-res*vec2(.5,wordY))/wordW+look*vec2(.006,.004); w=vec2(w.x+.5,w.y*wordR+.5);
 float wa=0.;vec3 wc=mix(vec3(.93),light*1.5+.2,.12)*(.55+.45*lit);
 if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.)wa=texture2D(mark,w).a*wordA;
 col=mix(col,wc,wa);
 // four men, back to front. x: place, y: size, z: light on him, w: how far forward he stands
 for(int i=0;i<4;i++){
  vec4 g=man[i];
  vec2 o=q+look*mix(.018,0.,g.w);
  vec2 k=vec2((o.x-.4-g.x)/g.y+.4,(o.y-.30)/g.y+.30);
  vec2 m=(k-crop.xy)/crop.zw;
  if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.&&g.z>.004){
   vec4 t=texture2D(model,m);vec3 f=t.rgb;float a=t.a;
   float e=max(0.,f.r-max(f.g,f.b));float mk=texture2D(shirt,m).r;
   float hi=max(f.g,f.b);vec3 re=mix(vec3(hi),vec3(hi,f.gb),.35)+e*cloth[i];f=mix(f,re,mk);
   float ex=max(0.,f.g-max(f.r,f.b))*(1.-mk);f.g-=ex;f+=ex*light*2.2;
   f*=.86+.22*smoothstep(-.35,.35,(k.x-.4)*look.x*2.+.1*sin(time*.4));
   // out of the light you only see his edge
   float dx=g.x>0.?-1.:1.;float side=a-.5*(texture2D(model,m+vec2(dx*.008,-.004)).a+texture2D(model,m+vec2(dx*.02,-.008)).a);
   f=f*g.z+light*max(0.,side)*1.25*(1.-g.w)*lit*min(1.,g.z*4.);
   // the first one arrives out of the dark from below
   f*=mix(1.,smoothstep(1.05-body*1.35,1.35-body*1.35,k.y),g.w);
   a*=mix(smoothstep(1.,.86,m.y)*min(1.,g.z*6.),1.,g.w);
   // the name covers whoever stands behind it
   col=mix(col,f,a*(1.-wa*(1.-g.w)));
  }
 }
 float vg=1.-.35*dot(v-.5,v-.5)*1.6; col*=vg;
 col+=(h(px+fract(time)*91.)-.5)*.028;
 col*=1.-push;
 gl_FragColor=vec4(col,1.);}`

export type Kit = { cloth: [number, number, number]; light: [number, number, number] }

export class Film {
  /** Camera and light, animated from outside. */
  s = { lit: 0, body: 0, word: 0, spread: 0, turn: 0, zoom: 0, dark: 0, lookX: 0, lookY: 0 }
  time = 0
  private adapt = new Adapt(1.6)
  private kits: Kit[]
  private loc: Record<string, WebGLUniformLocation | null> = {}
  private ratio = 3.18
  private textures: WebGLTexture[] = []
  private cv: HTMLCanvasElement
  private gl: WebGLRenderingContext

  /** Resolves to null if `alive` turns false while the pictures load. */
  static async create(cv: HTMLCanvasElement, kits: Kit[], alive: () => boolean) {
    const [model, shirt, mark] = await Promise.all([loadImage(modelUrl), loadImage(shirtUrl), loadImage(mediaUrl('wordmark', 1600)).catch(() => null)])
    if (!alive()) return null
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    if (!gl || gl.isContextLost()) throw new Error('WebGL is not available')
    return new Film(cv, gl, kits, model, shirt, mark)
  }

  private constructor(cv: HTMLCanvasElement, gl: WebGLRenderingContext, kits: Kit[], model: HTMLImageElement, shirt: HTMLImageElement, mark: HTMLImageElement | null) {
    this.cv = cv
    this.gl = gl
    this.kits = kits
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
    const a = gl.getAttribLocation(p, 'p')
    gl.enableVertexAttribArray(a)
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
    for (const u of 'model shirt mark res look photo time scale lit body wordA wordW wordY wordR push light crop man cloth'.split(' ')) this.loc[u] = gl.getUniformLocation(p, u)

    // Fallback: if the official wordmark cannot load, the wall stays empty.
    const blank = document.createElement('canvas')
    blank.width = blank.height = 2
    ;[model, shirt, mark ?? blank].forEach((img, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      const t = gl.createTexture()!
      this.textures.push(t)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.uniform1i(this.loc[['model', 'shirt', 'mark'][i]], i)
    })
    if (mark) this.ratio = mark.naturalWidth / mark.naturalHeight
    const { h, x, y, cw, ch } = SRC
    gl.uniform4f(this.loc.crop, x / h, y / h, cw / h, ch / h)
  }

  draw() {
    const { gl, cv, loc, s } = this
    const cw = cv.clientWidth
    const ch = cv.clientHeight
    if (!cw || !ch) return
    const dpr = this.adapt.dpr()
    const w = Math.round(cw * dpr)
    const h = Math.round(ch * dpr)
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    gl.viewport(0, 0, w, h)
    const tall = h > w
    // At rest: cap to hem. Pushed in: the embroidered line fills the frame.
    const z = s.zoom * s.zoom * (3 - 2 * s.zoom)
    const breathe = 1 + 0.012 * Math.sin(this.time * 0.35)
    const rest = tall ? Math.max(h * 1.12, w * 2.35) : h * 1.3
    const close = tall ? w * 4.6 : Math.min(w * 3.1, h * 5)
    const scale = rest * Math.pow(close / rest, z) * breathe
    const cx = SRC.w / SRC.h / 2
    const topRest = tall ? 0.03 : 0.115
    const eye = 0.567 // height of the embroidered line in the photograph
    const top = topRest * (1 - z) + (eye - (h * 0.5) / scale) * z
    const x = (cx - 0.004) * (1 - z) + 0.3955 * z
    gl.uniform2f(loc.res, w, h)
    gl.uniform1f(loc.scale, scale)
    gl.uniform2f(loc.photo, x + s.lookX * 0.006, top + s.lookY * 0.004)
    gl.uniform2f(loc.look, s.lookX, s.lookY)
    gl.uniform1f(loc.time, this.time)
    gl.uniform1f(loc.lit, s.lit)
    gl.uniform1f(loc.body, s.body)
    gl.uniform1f(loc.push, s.dark)
    gl.uniform1f(loc.wordA, s.word * (1 - Math.min(1, z * 2.4)))
    gl.uniform1f(loc.wordW, (tall ? w * 0.93 : w * 0.9) * (1 + z * 1.4) * (1.05 - 0.05 * s.word))
    gl.uniform1f(loc.wordY, tall ? 0.152 : 0.36)
    gl.uniform1f(loc.wordR, this.ratio)
    // Where everyone stands. The line-up is a ring seen from the front.
    const n = this.kits.length
    const reach = (tall ? 0.155 : 0.385) * s.spread * (1 + z * 1.6)
    const men = this.kits
      .map((kit, i) => {
        const a = ((i - s.turn) / n) * Math.PI * 2
        const front = Math.cos(a)
        const near = Math.max(0, Math.min(1, (front - 0.35) / 0.5))
        const k = near * near * (3 - 2 * near)
        const glow = k + (1 - k) * (0.05 + 0.2 * Math.max(0, front + 0.75)) * s.spread * (1 - Math.min(1, z * 2))
        return { kit, front, k, x: Math.sin(a) * reach, size: 1 - 0.13 * (1 - front), glow }
      })
      .sort((a, b) => a.front - b.front)
    gl.uniform4fv(loc.man, men.flatMap((m) => [m.x, m.size, m.glow, m.k]))
    gl.uniform3fv(loc.cloth, men.flatMap((m) => m.kit.cloth))
    // The room takes the light of whoever is in front.
    const sum = men.reduce((t, m) => t + m.k, 0) || 1
    const mix = (c: number) => men.reduce((t, m) => t + m.kit.light[c] * m.k, 0) / sum
    const dip = 0.62 + 0.38 * Math.min(1, Math.max(...men.map((m) => m.k)))
    gl.uniform3f(loc.light, mix(0) * dip, mix(1) * dip, mix(2) * dip)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  /**
   * Frees the pictures but keeps the context: a canvas only ever has one, and React's development
   * mode mounts the same canvas twice.
   */
  destroy() {
    this.textures.forEach((t) => this.gl.deleteTexture(t))
  }
}
