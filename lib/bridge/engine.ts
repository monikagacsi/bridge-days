import {
  createStage,
  layBricks,
  type Brick,
  type Stage,
} from "@/lib/bridge/bricks"
import {
  brickAt,
  clamp,
  createVisitors,
  ease,
  phaseAt,
} from "@/lib/bridge/choreography"
import { drawTrain } from "@/lib/bridge/train"
import { drawNessie, drawTroll } from "@/lib/bridge/visitors"

const PAINT_TIME = 1500

function mix(from: string, to: string, t: number) {
  const channels = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const end = channels(to)
  return `rgb(${channels(from)
    .map((v, i) => Math.round(v + (end[i] - v) * t))
    .join(",")})`
}

/**
 * The brick viaduct behind the page. It follows the scroll position, and its
 * state is readable on the canvas: data-phase, data-train and data-visitor.
 */
export function createBridge(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
  const visitors = createVisitors()
  let stage: Stage
  let bricks: Brick[]
  let painted = false
  let paintStart: number | null = null
  let progress = 0
  let gap = 0
  let closedAt: number | null = null
  let lastPicture = ""
  let frameId = 0

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    stage = createStage(window.innerWidth, window.innerHeight)
    canvas.width = stage.width * ratio
    canvas.height = stage.height * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    bricks = layBricks(stage)
    lastPicture = ""
  }

  function drawLand(colour: number) {
    const { width, height } = stage
    ctx.fillStyle = mix("#dcdfe0", "#cbe5ee", colour)
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = mix("#c3c7c8", "#8fb59a", colour)
    ctx.beginPath()
    ctx.moveTo(0, height)
    for (let x = 0; x <= width + 20; x += 20)
      ctx.lineTo(
        x,
        height * 0.8 + Math.sin((x / width) * 7 + 1) * height * 0.035
      )
    ctx.lineTo(width + 20, height)
    ctx.fill()
  }

  function drawBrick(brick: Brick, colour: number) {
    const { placed, rebuilt } = brickAt(progress, brick.order, brick.jitter)
    const fallen = 1 - placed
    const lift =
      rebuilt > 0 && rebuilt < 1
        ? Math.sin(rebuilt * Math.PI) * -stage.height * 0.07
        : 0
    const apart = (brick.x < stage.width / 2 ? -1 : 1) * gap * placed
    ctx.save()
    ctx.translate(
      brick.x * placed + brick.fallenX * fallen + apart,
      brick.y * placed + brick.fallenY * fallen + lift
    )
    ctx.rotate(brick.angle * placed + brick.fallenAngle * fallen)
    ctx.fillStyle =
      brick.x / stage.width + brick.jitter * 0.12 < colour * 1.15
        ? brick.colour
        : brick.grey
    ctx.fillRect(-brick.width / 2, -brick.height / 2, brick.width, brick.height)
    ctx.restore()
  }

  function frame(now: number) {
    frameId = requestAnimationFrame(frame)
    const still = reduced.matches
    const colour = !painted
      ? 0
      : still || paintStart === null
        ? 1
        : clamp((now - paintStart) / PAINT_TIME)

    const scrollable =
      document.documentElement.scrollHeight - window.innerHeight
    const target =
      still || !painted ? 0 : clamp(window.scrollY / Math.max(1, scrollable))
    progress += (target - progress) * 0.14
    if (still || Math.abs(target - progress) < 0.0004) progress = target

    // The two halves stay a little apart until the last brick is in, then click shut.
    const phase = phaseAt(painted, progress)
    const open = phase === "moving" ? 14 * clamp(progress / 0.12) : 0
    gap += (open - gap) * (phase === "moving" ? 0.12 : 0.32)
    if (phase !== "moving" && gap < 0.15) gap = 0
    if (phase !== "closed") closedAt = null
    else if (gap === 0) closedAt ??= now

    const visitor = visitors.update(now, closedAt !== null)
    const trainTime = closedAt === null ? null : now - closedAt
    const wasRunning = canvas.dataset.train === "running"
    const busy =
      visitor !== null ||
      (trainTime !== null && (trainTime < 100 || wasRunning))
    canvas.dataset.phase = phase
    canvas.dataset.visitor = visitor?.kind ?? ""
    if (trainTime === null) canvas.dataset.train = ""

    // Nothing moved since the last frame, so leave the picture as it is.
    const picture = [colour, progress, gap, visitor?.kind, busy].join()
    if (!busy && picture === lastPicture) return
    lastPicture = picture

    drawLand(colour)
    for (const brick of bricks) drawBrick(brick, colour)
    if (visitor) {
      const t = now - visitor.arrivedAt
      const out =
        ease(clamp(t / 1300)) * ease(clamp((visitor.stays - t) / 1300))
      const draw = visitor.kind === "nessie" ? drawNessie : drawTroll
      draw(ctx, stage, visitor, t, out)
    }
    ctx.fillStyle = mix("#a3a9ab", "#2f7f93", colour)
    ctx.fillRect(0, stage.waterY, stage.width, stage.height)
    if (trainTime !== null)
      canvas.dataset.train = drawTrain(ctx, stage, trainTime)
        ? "running"
        : "gone"
  }

  resize()
  window.addEventListener("resize", resize)
  frameId = requestAnimationFrame(frame)

  return {
    paint(animate: boolean) {
      if (!painted) paintStart = animate ? performance.now() : null
      painted = true
    },
    grey() {
      painted = false
    },
    destroy() {
      cancelAnimationFrame(frameId)
      window.removeEventListener("resize", resize)
    },
  }
}
