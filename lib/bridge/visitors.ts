import type { Stage } from "@/lib/bridge/bricks"
import { clamp, ease, type Visitor } from "@/lib/bridge/choreography"

/** `t` is the time since arrival, `env` how far out of hiding, 0 to 1. */

// Swims right to left, against the train. Everything below the waterline is hidden.
export function drawNessie(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  visitor: Visitor,
  t: number,
  env: number
) {
  const { width: W, height: Hh, small } = stage
  const k = small ? 0.72 : 1,
    wy = Hh * 0.95,
    X = visitor.x * W - (t / visitor.stays) * Math.min(W * 0.45, 520),
    C = "#2b5a47",
    L = "#3f7a60"
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, wy + 1)
  ctx.clip()
  ctx.translate(X, wy + (1 - env) * 92 * k)
  ctx.scale(k, k)
  ctx.strokeStyle = C
  ctx.lineCap = "round"
  ;[
    [62, 19, 27, 11.5],
    [108, 15, 20, 10],
  ].forEach(([a, w, h, lw], i) => {
    const o = Math.sin(t / 330 - i * 0.9) * 3
    ctx.lineWidth = lw
    ctx.beginPath()
    ctx.moveTo(a - w, 14)
    ctx.bezierCurveTo(a - w * 0.8, -h + o, a + w * 0.8, -h + o, a + w, 14)
    ctx.stroke()
  })
  ctx.fillStyle = C
  ctx.beginPath()
  ctx.moveTo(137, 10)
  ctx.quadraticCurveTo(148, -2, 151, -16 + Math.sin(t / 300) * 3)
  ctx.quadraticCurveTo(157, 1, 146, 12)
  ctx.fill()
  const n = Math.sin(t / 420) * 3
  ctx.strokeStyle = C
  ctx.lineCap = "round"
  ctx.lineWidth = 11.5
  ctx.beginPath()
  ctx.moveTo(26, 14)
  ctx.bezierCurveTo(18, -22, 34, -40, 14 + n, -62)
  ctx.stroke()
  ctx.fillStyle = C
  ctx.beginPath()
  ctx.ellipse(4 + n, -66, 17, 8.5, -0.12, 0, 7)
  ctx.fill()
  ;[
    [11, -76],
    [17, -73],
  ].forEach((h) => {
    ctx.beginPath()
    ctx.arc(h[0] + n, h[1], 2.6, 0, 7)
    ctx.fill()
  })
  ctx.fillStyle = L
  ;[
    [23.5, -10, 2.6],
    [23.5, -27, 2.3],
    [20, -42, 2],
  ].forEach((q) => {
    ctx.beginPath()
    ctx.arc(q[0], q[1], q[2], 0, 7)
    ctx.fill()
  })
  const bl = t % 2600 < 130
  ctx.fillStyle = "#fff"
  ctx.beginPath()
  ctx.ellipse(4 + n, -69, 3.8, bl ? 0.8 : 3.8, 0, 0, 7)
  ctx.fill()
  if (!bl) {
    ctx.fillStyle = "#2a1916"
    ctx.beginPath()
    ctx.arc(2.8 + n, -69, 1.9, 0, 7)
    ctx.fill()
  }
  ctx.strokeStyle = "#1b3b2e"
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(-11 + n, -63.5)
  ctx.quadraticCurveTo(-4 + n, -60, 3 + n, -62)
  ctx.stroke()
  ctx.restore()
  ctx.strokeStyle = "#d8eef2"
  ctx.lineWidth = 2
  ctx.globalAlpha = env * 0.85
  ;[
    [23, 13],
    [62, 28],
    [108, 23],
  ].forEach(([a, w], i) => {
    ctx.beginPath()
    ctx.ellipse(
      X + a * k,
      wy + 4,
      (w + Math.sin(t / 260 + i) * 3) * k,
      3,
      0,
      0,
      7
    )
    ctx.stroke()
  })
  ctx.globalAlpha = 1
}

// Leans out from behind the foot of an arch, looking down at about 45 degrees.
// Clipped to the arch opening, so the masonry always hides the rest.
export function drawTroll(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  visitor: Visitor,
  t: number,
  env: number
) {
  const {
    height: Hh,
    archSpacing: sp,
    archRadius: rad,
    brickHeight: bh,
    springY: ay,
    arches,
  } = stage
  const pier = 1 + Math.floor(visitor.pier * (arches - 1))
  const ri = rad - bh * 0.75,
    d = visitor.side,
    cx = pier * sp + (d * sp) / 2,
    A = 0.42,
    s = clamp(sp / 480, 0.4, 0.6),
    peek = ease(env) * (0.92 + 0.08 * Math.sin(t / 600)),
    S1 = "#7c8a4e",
    S2 = "#66733d"
  ctx.save()
  ctx.translate(cx, ay)
  ctx.scale(d, 1) // the troll's pier is now always on the left
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, ri, Math.PI, 0)
  ctx.lineTo(ri, Hh * 0.95 - ay)
  ctx.lineTo(-ri, Hh * 0.95 - ay)
  ctx.closePath()
  ctx.clip()
  ctx.translate(-ri * Math.cos(A), -ri * Math.sin(A))
  ctx.rotate(0.78 + Math.sin(t / 900) * 0.05)
  ctx.scale(s, s)
  ctx.translate(-48 + peek * 66, 0)
  ctx.fillStyle = "#5b4636"
  ctx.beginPath()
  ctx.ellipse(-34, 20, 30, 30, 0, 0, 7)
  ctx.fill() // shoulder
  ctx.fillStyle = "#c4622d"
  for (let i = 0; i < 6; i++) {
    ctx.save()
    ctx.translate(-12 + i * 5, -22)
    ctx.rotate(-0.75 + i * 0.27 + Math.sin(t / 500 + i) * 0.05)
    ctx.beginPath()
    ctx.moveTo(-5, 4)
    ctx.lineTo(0, -23)
    ctx.lineTo(5, 4)
    ctx.fill()
    ctx.restore()
  } // hair
  ctx.fillStyle = S2
  ctx.beginPath()
  ctx.moveTo(-14, -8)
  ctx.lineTo(-46, -20)
  ctx.lineTo(-18, 12)
  ctx.fill() // ear
  ctx.fillStyle = S1
  ctx.beginPath()
  ctx.ellipse(0, 2, 29, 28, 0, 0, 7)
  ctx.fill()
  const bl = t % 2300 < 140,
    lx = Math.sin(t / 900) * 2.4
  ;[
    [2, -6, 6.5],
    [18, -6, 5.5],
  ].forEach((e) => {
    ctx.fillStyle = "#fff"
    ctx.beginPath()
    ctx.ellipse(e[0], e[1], e[2], bl ? 1 : e[2], 0, 0, 7)
    ctx.fill()
    if (!bl) {
      ctx.fillStyle = "#2a1916"
      ctx.beginPath()
      ctx.arc(e[0] + 1.5 + lx, e[1] + 0.5, 2.7, 0, 7)
      ctx.fill()
    }
  })
  ctx.strokeStyle = "#4b542c"
  ctx.lineWidth = 3.4
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.moveTo(-6, -15)
  ctx.lineTo(8, -13)
  ctx.moveTo(13, -13)
  ctx.lineTo(24, -15)
  ctx.stroke()
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(-4, 18)
  ctx.quadraticCurveTo(9, 25, 21, 15)
  ctx.stroke()
  ctx.fillStyle = "#fff"
  ctx.beginPath()
  ctx.moveTo(1, 20)
  ctx.lineTo(4, 12)
  ctx.lineTo(7, 21)
  ctx.fill()
  ctx.fillStyle = S2
  ctx.beginPath()
  ctx.ellipse(15, 5, 11, 8.5, 0.2, 0, 7)
  ctx.fill()
  ctx.restore()
  const g = ease(clamp(t / 500)) * ease(clamp((visitor.stays - t) / 500))
  ctx.fillStyle = "#8f9d5a"
  ctx.strokeStyle = "#4f5a2c"
  ctx.lineWidth = 1.2 // fingers curl over the arch stones
  for (let i = 0; i < 4; i++) {
    const f = -0.1 + (i * 8 * s) / ri,
      l = (i == 0 || i == 3 ? 13 : 16) * s * g
    ctx.save()
    ctx.rotate(f)
    ctx.beginPath()
    ctx.roundRect(-ri - l + 2 * g, -3.6 * s, l, 7.2 * s, 3.6 * s)
    ctx.fill()
    if (g > 0.4) ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}
