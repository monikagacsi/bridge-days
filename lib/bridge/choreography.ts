export const clamp = (v: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, v))
export const ease = (t: number) => t * t * (3 - 2 * t)

export type Phase = "grey" | "whole" | "moving" | "closed"

const START = 0.004
const CLOSED = 0.985

/** What the bridge is doing, given how far down the page the visitor is. */
export function phaseAt(painted: boolean, progress: number): Phase {
  if (!painted) return "grey"
  if (progress < START) return "whole"
  return progress > CLOSED ? "closed" : "moving"
}

/**
 * How much of a brick is in place, 1 being laid. Bricks tumble at the start
 * of the scroll, then fly back in order from one bank to the other.
 */
export function brickAt(progress: number, order: number, jitter: number) {
  const fallen = ease(clamp((progress - jitter * 0.03) / 0.05))
  const rebuilt = ease(clamp((progress - 0.12 - order * 0.78) / 0.07))
  return { placed: Math.max(1 - fallen, rebuilt), rebuilt }
}

export type Visitor = {
  kind: "nessie" | "troll"
  arrivedAt: number
  stays: number
  /** 0 to 1, across the screen */
  x: number
  /** Which side of the pier the troll leans out from */
  side: 1 | -1
  /** Which pier, 0 to 1, among those with an arch on both sides */
  pier: number
}

/**
 * Nessie and the troll only turn up while someone lingers at the finished
 * bridge, one at a time. Nessie always comes first.
 */
export function createVisitors(random = Math.random) {
  const between = (a: number, b: number) => a + random() * (b - a)
  let current: Visitor | null = null
  let last: Visitor["kind"] | null = null
  let nextAt = 0

  return {
    update(now: number, closed: boolean): Visitor | null {
      if (!closed) {
        nextAt = 0
        return (current = null)
      }
      if (current && now - current.arrivedAt > current.stays) {
        current = null
        nextAt = now + between(6000, 14000)
      }
      if (current) return current
      if (!nextAt) nextAt = now + between(4000, 8000)
      if (now < nextAt) return null
      const other = last === "nessie" ? "troll" : "nessie"
      const kind: Visitor["kind"] = !last || random() < 0.7 ? other : last
      last = kind
      current = {
        kind,
        arrivedAt: now,
        stays: kind === "nessie" ? 9500 : 6500,
        x: between(0.5, 0.88),
        side: random() < 0.5 ? -1 : 1,
        pier: random(),
      }
      return current
    },
  }
}
