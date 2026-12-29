/**
 * Lookbook transition, in raw WebGL (one quad, one program, no library).
 * A line of light crosses the photograph and the next one is behind it; pixels near it stretch.
 */
import { loadImage } from './cutout'

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
const FRAG = `precision mediump float;varying vec2 v;
uniform sampler2D a,b;uniform vec2 fa,fb;uniform float t,dir,drag;
vec4 pic(sampler2D s,vec2 f,vec2 u){vec2 q=(u-.5)*f+.5;q.y=1.-q.y;
 if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);return texture2D(s,q);}
void main(){
 vec2 u=v; float bow=(u.y-.5); u.x+=drag*(.25-bow*bow)*.9;
 float x=dir>0.?1.-u.x:u.x;
 float e=t*1.42-.2+bow*.2; float d=x-e; float k=sin(3.14159*clamp(t,0.,1.));
 vec2 ua=u,ub=u; float s=dir>0.?-1.:1.;
 ua.x+=s*exp(-max(d,0.)*7.)*.16*k; ub.x-=s*exp(-max(-d,0.)*7.)*.22*k;
 vec4 c=d>0.?pic(a,fa,ua):pic(b,fb,ub);
 float on=step(.001,t)*step(t,.999);
 c.rgb+=on*(vec3(1.,.9,.8)*exp(-abs(d)*150.)+c.rgb*vec3(1.,.55,.4)*exp(-abs(d)*13.)*1.6);
 c.a=max(c.a,on*exp(-abs(d)*60.));
 gl_FragColor=vec4(min(c.rgb,vec3(c.a)),c.a);}`

export class Tear {
  private gl: WebGLRenderingContext
  private loc: Record<string, WebGLUniformLocation | null> = {}
  private tex = new Map<string, { t: WebGLTexture; r: number }>()
  private a = ''
  private b = ''
  t = 0
  dir = 1
  drag = 0
  private cv: HTMLCanvasElement

  static create(cv: HTMLCanvasElement) {
    try {
      const gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power' })
      return gl ? new Tear(cv, gl) : null
    } catch {
      return null
    }
  }

  private constructor(cv: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.cv = cv
    this.gl = gl
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
      return s
    }
    const pr = gl.createProgram()!
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(pr)
    gl.useProgram(pr)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(pr, 0, 'p')
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0)
    for (const n of ['a', 'b', 'fa', 'fb', 't', 'dir', 'drag']) this.loc[n] = gl.getUniformLocation(pr, n)
    gl.uniform1i(this.loc.a, 0)
    gl.uniform1i(this.loc.b, 1)
  }

  async load(src: string) {
    if (this.tex.has(src)) return
    const img = await loadImage(src)
    const { gl } = this
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    this.tex.set(src, { t, r: img.naturalWidth / img.naturalHeight })
  }
  has = (src: string) => this.tex.has(src)
  show(a: string, b = a) {
    this.a = a
    this.b = b
  }
  draw() {
    const { gl, cv } = this
    const dpr = Math.min(devicePixelRatio || 1, 1.75)
    const w = Math.round(cv.clientWidth * dpr)
    const h = Math.round(cv.clientHeight * dpr)
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const A = this.tex.get(this.a)
    const B = this.tex.get(this.b)
    if (!A || !B || !w) return
    const fit = (r: number): [number, number] => {
      const c = w / h
      return c > r ? [c / r, 1] : [1, r / c]
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, A.t)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, B.t)
    gl.uniform2f(this.loc.fa, ...fit(A.r))
    gl.uniform2f(this.loc.fb, ...fit(B.r))
    gl.uniform1f(this.loc.t, this.t)
    gl.uniform1f(this.loc.dir, this.dir)
    gl.uniform1f(this.loc.drag, this.drag)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  destroy() {
    this.tex.forEach((x) => this.gl.deleteTexture(x.t))
    this.tex.clear()
  }
}
