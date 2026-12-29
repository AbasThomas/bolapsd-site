/** Pure pixel work, shared by the background worker and the fallback on the page. */
export type Rule = {
  /** Lightest channel floor for "this is studio background". */
  floor: number
  /** Also open white areas closed in by the piece (a sleeve gap, the middle of a cuff). */
  holes: boolean
  /** Cut even when very little background shows. */
  force: boolean
}

/** Returns true if the picture has a background of its own and was left whole. */
export function cut(px: Uint8ClampedArray, w: number, h: number, { floor, holes, force }: Rule): boolean {
  const n = w * h
  const seen = new Uint8Array(n)
  const stack = new Int32Array(n)
  let top = 0
  const light = (i: number) => {
    const o = i * 4
    return Math.min(px[o], px[o + 1], px[o + 2])
  }
  const push = (i: number, mark: number, f: number) => {
    if (seen[i] || light(i) < f) return
    seen[i] = mark
    stack[top++] = i
  }
  let region: number[] = []
  const flood = (mark: number, f: number) => {
    let size = 0
    while (top) {
      const i = stack[--top]
      size++
      if (mark === 2) region.push(i)
      const x = i % w
      if (x > 0) push(i - 1, mark, f)
      if (x < w - 1) push(i + 1, mark, f)
      if (i >= w) push(i - w, mark, f)
      if (i < n - w) push(i + w, mark, f)
    }
    return size
  }
  for (let x = 0; x < w; x++) {
    push(x, 1, floor)
    push((h - 1) * w + x, 1, floor)
  }
  for (let y = 0; y < h; y++) {
    push(y * w, 1, floor)
    push(y * w + w - 1, 1, floor)
  }
  const bare = flood(1, floor)
  if (bare < n * 0.1 && !force) return true

  if (holes) {
    const min = n * 0.0004
    for (let i = 0; i < n; i++) {
      if (seen[i] || light(i) < 253) continue
      region = []
      push(i, 2, 246)
      // Small glints are the metal or the thread, not a hole.
      if (flood(2, 246) >= min) for (const j of region) seen[j] = 1
    }
    for (let j = 0; j < n; j++) if (seen[j] === 2) seen[j] = 0
  }

  const near = (i: number) => {
    const x = i % w
    const l = x > 1 ? 2 : x
    const r = x < w - 2 ? 2 : w - 1 - x
    for (let dy = -2; dy <= 2; dy++) {
      const row = i + dy * w
      if (row < 0 || row >= n) continue
      for (let dx = -l; dx <= r; dx++) if (seen[row + dx]) return true
    }
    return false
  }
  // Clear the background, then un-mix white from a two pixel edge so no pale halo is left.
  for (let i = 0; i < n; i++) {
    const o = i * 4
    if (seen[i]) {
      px[o + 3] = 0
      continue
    }
    const m = light(i)
    if (m > 150 && near(i)) {
      const a = Math.max(0.02, (255 - m) / 105)
      px[o + 3] = Math.round(255 * a)
      for (let k = 0; k < 3; k++) px[o + k] = Math.max(0, (px[o + k] - 255 * (1 - a)) / a)
    }
  }
  return false
}

/** Edges of what is left, so a piece can be placed by its cloth and not by its photograph. */
export function bounds(px: Uint8ClampedArray, w: number, h: number): [number, number, number, number] {
  let x0 = w
  let y0 = h
  let x1 = 0
  let y1 = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] > 120) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        y1 = y
      }
  return x1 > x0 ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : [0, 0, w, h]
}
