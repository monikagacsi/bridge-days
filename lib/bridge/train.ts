import type { Stage } from "@/lib/bridge/bricks"

/**
 * Steam locomotive with three carriages. Drawn around the rail (y = 0) and
 * scaled to the screen. Returns false once it has left.
 */
export function drawTrain(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  t: number
): boolean {
  const y = 0
  const K = stage.small ? 0.56 : 0.7
  const V = 0.13 / K
  const X = -140 + t * V
  const R = (c: string, a: number, b: number, w: number, h: number, r = 0) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.roundRect(a, b, w, h, r)
    ctx.fill()
  }
  const O = (c: string, a: number, b: number, r: number) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(a, b, r, 0, 7)
    ctx.fill()
  }
  if ((X - 1000) * K > stage.width) return false
  ctx.save()
  ctx.translate(0, stage.deckY)
  ctx.scale(K, K)
  const wheel = (a: number, r: number) => {
    O("#2a1916", a, y - r, r)
    ctx.strokeStyle = "#e9d9c8"
    ctx.lineWidth = 1.5
    const g = X / r
    ctx.beginPath()
    for (const k of [0, Math.PI / 2]) {
      ctx.moveTo(
        a - Math.cos(g + k) * r * 0.7,
        y - r - Math.sin(g + k) * r * 0.7
      )
      ctx.lineTo(
        a + Math.cos(g + k) * r * 0.7,
        y - r + Math.sin(g + k) * r * 0.7
      )
    }
    ctx.stroke()
  }
  const every = 150,
    life = 2100,
    cx = 88
  for (
    let e = Math.floor(t / every) * every;
    e > t - life && e >= 0;
    e -= every
  ) {
    const q = (t - e) / life,
      n = Math.sin(e * 12.9) * 0.5 + 0.5
    ctx.globalAlpha = (1 - q) * 0.92
    O(
      "#fff",
      -140 + e * V + cx - q * 26,
      y - 60 - q * (70 + n * 34),
      5 + q * (15 + n * 9)
    )
  }
  ctx.globalAlpha = 1
  const bob = Math.sin(t / 70) * 0.6
  for (let i = 1; i <= 3; i++) {
    const a = X - i * 86 + 4,
      b = y - 37 - bob * (i % 2 ? 1 : -1)
    R("#2a1916", a + 76, y - 15, 14, 3)
    R("#ffc83d", a, b, 78, 28, 4)
    R("#a63d2a", a - 2, b - 4, 82, 6, 3)
    for (let k = 0; k < 4; k++) R("#fff", a + 8 + k * 17, b + 7, 11, 10, 1.5)
    wheel(a + 17, 7)
    wheel(a + 61, 7)
  }
  const b = y - bob
  R("#17596c", X + 34, b - 40, 62, 24, 8) // boiler
  R("#ffc83d", X + 52, b - 40, 4, 24)
  R("#ffc83d", X + 72, b - 40, 4, 24)
  R("#17596c", X + 4, b - 54, 34, 42, 3)
  R("#a63d2a", X - 1, b - 59, 44, 7, 3)
  R("#cbe5ee", X + 13, b - 47, 16, 14, 2) // cab
  R("#2a1916", X + 82, b - 55, 11, 17)
  R("#2a1916", X + 78, b - 60, 19, 7, 2) // chimney
  R("#ffc83d", X + 60, b - 46, 10, 8, 4)
  R("#2a1916", X + 94, b - 37, 5, 18, 2)
  O("#ffc83d", X + 100, b - 31, 3.5) // dome, front, lamp
  R("#a63d2a", X + 4, b - 17, 96, 6, 2)
  ctx.fillStyle = "#a63d2a"
  ctx.beginPath()
  ctx.moveTo(X + 98, y - 15)
  ctx.lineTo(X + 114, y - 1)
  ctx.lineTo(X + 98, y - 1)
  ctx.fill()
  wheel(X + 20, 11)
  wheel(X + 48, 11)
  wheel(X + 72, 8)
  wheel(X + 90, 8)
  const g = X / 11
  R("#e9d9c8", X + 20 + Math.cos(g) * 5, y - 12.5 + Math.sin(g) * 5, 28, 3, 1.5)
  ctx.restore()
  return true
}
