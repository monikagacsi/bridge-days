import { clamp } from "@/lib/bridge/choreography"

/** Everything drawn on the canvas is placed relative to this. */
export type Stage = {
  width: number
  height: number
  /** The road, where the year stands and the train runs */
  deckY: number
  waterY: number
  arches: number
  archSpacing: number
  archRadius: number
  /** Where the arches start to curve */
  springY: number
  brickHeight: number
  small: boolean
}

export type Brick = {
  x: number
  y: number
  width: number
  height: number
  angle: number
  colour: string
  grey: string
  /** 0 to 1: when this brick flies back into place */
  order: number
  jitter: number
  /** Where it lies once it has fallen */
  fallenX: number
  fallenY: number
  fallenAngle: number
}

const BRICKS = ["#a63d2a", "#b54a34", "#983522", "#ad4430", "#bf5a41"]
const COPING = "#e9d9c8"
const ARCH = "#e0a183"

/** Repeatable, so resizing the window doesn't reshuffle the bricks. */
function seededRandom(seed = 77) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

function toGrey(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const level = Math.round(95 + (r * 0.3 + g * 0.6 + b * 0.1) * 0.5)
  return `rgb(${level},${level + 3},${level + 4})`
}

export function createStage(width: number, height: number): Stage {
  const small = width < 760
  const arches = small ? 3 : 5
  const archSpacing = width / arches
  const archRadius = archSpacing * 0.37
  const brickHeight = small ? 10 : 13
  const deckY = height * 0.66
  return {
    width,
    height,
    deckY,
    waterY: height * 0.95,
    arches,
    archSpacing,
    archRadius,
    springY: deckY + brickHeight * 4 + archRadius,
    brickHeight,
    small,
  }
}

export function layBricks(stage: Stage): Brick[] {
  const {
    width,
    height,
    deckY,
    waterY,
    arches,
    archSpacing,
    archRadius,
    springY,
    brickHeight,
  } = stage
  const brickWidth = stage.small ? 26 : 36
  const random = seededRandom()
  const bricks: Brick[] = []

  const lay = (
    x: number,
    y: number,
    w: number,
    h: number,
    angle: number,
    colour: string,
    order: number
  ) =>
    bricks.push({
      x,
      y,
      width: w,
      height: h,
      angle,
      colour,
      grey: toGrey(colour),
      order: clamp(order),
      jitter: random(),
      fallenX: x + (random() - 0.5) * width * 0.16,
      fallenY: height - 6 - random() ** 2 * height * 0.09,
      fallenAngle: (random() - 0.5) * 2.6,
    })

  // Courses of bricks, leaving the arches open
  for (let top = deckY, row = 0; top < waterY; top += brickHeight, row++)
    for (
      let left = (-(row % 2) * brickWidth) / 2;
      left < width + brickWidth;
      left += brickWidth
    ) {
      const x = left + brickWidth / 2
      const y = top + brickHeight / 2
      const fromCentre = x - (Math.floor(x / archSpacing) + 0.5) * archSpacing
      const underArch =
        Math.abs(fromCentre) < archRadius + brickHeight * 0.6 && y > springY
      const inArch =
        Math.hypot(fromCentre, y - springY) < archRadius + brickHeight * 1.05
      if (underArch || inArch) continue
      const fromBase = 1 - (top - deckY) / (waterY - deckY)
      const colour =
        row === 0 ? COPING : BRICKS[Math.floor(random() * BRICKS.length)]
      lay(
        x,
        y,
        brickWidth - 2,
        brickHeight - 2,
        0,
        colour,
        (x / width) * 0.86 + fromBase * 0.12 + random() * 0.02
      )
    }

  // The ring of stones around each arch
  const stones = Math.round((Math.PI * archRadius) / (brickHeight + 1))
  for (let arch = 0; arch < arches; arch++)
    for (let i = 0; i <= stones; i++) {
      const angle = Math.PI + (i / stones) * Math.PI
      const centre = (arch + 0.5) * archSpacing
      const r = archRadius + brickHeight * 0.1
      lay(
        centre + Math.cos(angle) * r,
        springY + Math.sin(angle) * r,
        brickHeight * 1.7,
        brickHeight - 2,
        angle,
        ARCH,
        ((centre + Math.cos(angle) * archRadius) / width) * 0.86 + 0.1
      )
    }
  return bricks
}
