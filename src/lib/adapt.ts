/** Watches how long frames take and gives up sharpness before smoothness on a slow device. */
export class Adapt {
  private last = 0
  private slow = 0
  private scale = 1
  private most: number
  constructor(most: number) {
    this.most = most
  }
  /** Pixels per CSS pixel to draw at. Call once per frame. Never softer than the screen's own grid. */
  dpr() {
    const now = performance.now()
    const gap = now - this.last
    this.last = now
    if (gap < 400) this.slow += ((gap > 24 ? 1 : 0) - this.slow) * 0.08
    if (this.slow > 0.6 && this.scale > 0.6) {
      this.scale *= 0.75
      this.slow = 0
    }
    return Math.max(1, Math.min(devicePixelRatio || 1, this.most) * this.scale)
  }
}
