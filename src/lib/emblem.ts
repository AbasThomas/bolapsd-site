/**
 * The BOLAPSD emblem in metal. The outline of the official logo is traced into a wall and closed with
 * two faces, which gives a true solid from the real artwork for the price of three draws. Shaded as chrome in a dark studio with one coloured lamp.
 */
import { Adapt } from './adapt'
import { loadImage } from './cutout'
import { mediaUrl } from '../data/assets'
import type { RGB } from './light'

/** Grid the outline is traced on. */
const N = 320
const DEPTH = 0.3
const VERT = `attribute vec3 p;uniform mat4 m;uniform mat3 r;varying vec2 u;varying vec3 w;
void main(){u=p.xy*.5+.5;u.y=1.-u.y;w=r*p;gl_Position=m*vec4(p,1.);}`
const FRAG = `precision highp float;varying vec2 u;varying vec3 w;uniform sampler2D logo,soft;uniform mat3 r;uniform vec3 lamp,eye;uniform float face,sweep;
vec3 env(vec3 d){
 float up=d.y*.5+.5;
 vec3 c=mix(lamp*2.6,vec3(.03),smoothstep(.0,.52,up));
 c+=vec3(1.,.98,.95)*smoothstep(.035,.0,abs(d.x*.8+d.y*.35-.42+sweep))*2.4*step(-.4,d.z);
 c+=vec3(.75,.8,.85)*smoothstep(.16,.0,abs(d.x+.62))*1.5;
 c+=vec3(.95)*smoothstep(.5,1.,d.y)*1.1;
 return c;}
void main(){
 if(abs(face)>.5&&texture2D(logo,u).a<.5)discard;
 vec2 e=vec2(.006,0.);
 vec2 g=vec2(texture2D(soft,u+e.xy).r-texture2D(soft,u-e.xy).r,texture2D(soft,u+e.yx).r-texture2D(soft,u-e.yx).r);
 vec3 side=normalize(vec3(-g.x,g.y,.0001));
 float bev=clamp(length(g)*9.,0.,1.);
 vec3 n=abs(face)>.5?normalize(vec3(-g.x*7.*bev,g.y*7.*bev,face)):side;
 n=normalize(r*n);
 vec3 v=normalize(w-eye);
 vec3 c=env(reflect(v,n));
 float fr=pow(1.-max(0.,dot(-v,n)),3.);
 c=c*(.8+.6*fr)+lamp*.10;
 if(abs(face)<.5)c*=.72;
 gl_FragColor=vec4(c/(1.+c*.28),1.);}`

/** Marching squares: every place the logo's edge crosses the grid becomes a strip of wall. */
function wall(img: HTMLImageElement) {
  const c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, 0, 0, N, N)
  const px = g.getImageData(0, 0, N, N).data
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : px[(y * N + x) * 4 + 3] / 255)
  const H = DEPTH / 2
  const out: number[] = []
  for (let y = -1; y < N; y++)
    for (let x = -1; x < N; x++) {
      const v = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]
      const corner = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]
      const cross: number[][] = []
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        if (v[i] >= 0.5 === v[j] >= 0.5) continue
        const t = (0.5 - v[i]) / (v[j] - v[i])
        const gx = corner[i][0] + (corner[j][0] - corner[i][0]) * t
        const gy = corner[i][1] + (corner[j][1] - corner[i][1]) * t
        cross.push([((gx + 0.5) / N) * 2 - 1, 1 - ((gy + 0.5) / N) * 2])
      }
      for (let i = 0; i + 1 < cross.length; i += 2) {
        const [a, b] = [cross[i], cross[i + 1]]
        out.push(...a, -H, ...b, -H, ...a, H, ...a, H, ...b, -H, ...b, H)
      }
    }
  return out
}

type M = number[]
const mul = (a: M, b: M) => {
  const o = new Array<number>(16).fill(0)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return o
}

export class Emblem {
  s = { ry: -0.5, rx: 0.12, x: 0, y: 0, cam: 3.5, sweep: 0 }
  lamp: RGB = [0.7, 0.03, 0.06]
  private loc: Record<string, WebGLUniformLocation | null> = {}
  private walls = 0
  private adapt = new Adapt(1.6)
  private textures: WebGLTexture[] = []
  private cv: HTMLCanvasElement
  private gl: WebGLRenderingContext

  static async create(cv: HTMLCanvasElement, alive: () => boolean) {
    const img = await loadImage(mediaUrl('bird', 1000))
    if (!alive()) return null
    const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true })
    if (!gl || gl.isContextLost()) throw new Error('WebGL is not available')
    return new Emblem(cv, gl, img)
  }

  private constructor(cv: HTMLCanvasElement, gl: WebGLRenderingContext, img: HTMLImageElement) {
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
    const quad = (z: number) => [-1, -1, z, 1, -1, z, -1, 1, z, -1, 1, z, 1, -1, z, 1, 1, z]
    const sides = wall(img)
    this.walls = sides.length / 3
    const shape = [...quad(-DEPTH / 2), ...quad(DEPTH / 2)].concat(sides)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(p, 'p')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0)
    for (const n of 'm r logo soft lamp eye face sweep'.split(' ')) this.loc[n] = gl.getUniformLocation(p, n)

    // A soft copy of the shape gives the direction of every edge.
    const S = 256
    const c = document.createElement('canvas')
    c.width = c.height = S
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(img, 0, 0, S, S)
    const d = g.getImageData(0, 0, S, S)
    let f = new Float32Array(S * S)
    for (let i = 0; i < f.length; i++) f[i] = d.data[i * 4 + 3] / 255
    for (let pass = 0; pass < 3; pass++) {
      for (const step of [1, S]) {
        const o = new Float32Array(S * S)
        for (let i = 0; i < f.length; i++) {
          let sum = 0
          for (let k = -3; k <= 3; k++) sum += f[Math.max(0, Math.min(f.length - 1, i + k * step))]
          o[i] = sum / 7
        }
        f = o
      }
    }
    for (let i = 0; i < f.length; i++) {
      d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = f[i] * 255
      d.data[i * 4 + 3] = 255
    }
    g.putImageData(d, 0, 0)
    ;[img, c].forEach((src, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      const t = gl.createTexture()!
      this.textures.push(t)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    })
    gl.uniform1i(this.loc.logo, 0)
    gl.uniform1i(this.loc.soft, 1)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0, 0, 0, 0)
  }

  draw() {
    const { gl, cv, loc, s } = this
    if (!cv.clientWidth) return
    const dpr = this.adapt.dpr()
    const w = Math.round(cv.clientWidth * dpr)
    const h = Math.round(cv.clientHeight * dpr)
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const asp = w / h
    const f = 1.75 * Math.min(1, asp * 1.45)
    const near = 0.02
    const far = 20
    const proj = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]
    const [cy, sy, cx, sx] = [Math.cos(s.ry), Math.sin(s.ry), Math.cos(s.rx), Math.sin(s.rx)]
    // Rx * Ry, column major
    const rot = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]
    const model = [rot[0], rot[1], rot[2], 0, rot[3], rot[4], rot[5], 0, rot[6], rot[7], rot[8], 0, -s.x, -s.y, -s.cam, 1]
    gl.uniformMatrix4fv(loc.m, false, mul(proj, model))
    gl.uniformMatrix3fv(loc.r, false, rot)
    gl.uniform3f(loc.lamp, ...this.lamp)
    gl.uniform3f(loc.eye, s.x, s.y, s.cam)
    gl.uniform1f(loc.sweep, s.sweep)
    for (const [face, first, count] of [
      [0, 12, this.walls],
      [-1, 0, 6],
      [1, 6, 6],
    ]) {
      gl.uniform1f(loc.face, face)
      gl.drawArrays(gl.TRIANGLES, first, count)
    }
  }
  destroy() {
    this.textures.forEach((t) => this.gl.deleteTexture(t))
  }
}
