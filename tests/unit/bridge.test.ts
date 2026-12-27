import { describe, expect, it } from "vitest"
import { createStage, layBricks } from "@/lib/bridge/bricks"
import { brickAt, createVisitors, phaseAt } from "@/lib/bridge/choreography"

describe("phaseAt", () => {
  it.each([
    [false, 0, "grey"],
    [false, 1, "grey"],
    [true, 0, "whole"],
    [true, 0.5, "moving"],
    [true, 1, "closed"],
  ])("painted %s at %d is %s", (painted, progress, phase) => {
    expect(phaseAt(painted, progress)).toBe(phase)
  })
})

describe("bricks", () => {
  it.each([
    [375, 812],
    [1280, 800],
    [2560, 1300],
  ])("%i×%i: whole at both ends, down in between", (w, h) => {
    const bricks = layBricks(createStage(w, h))
    const placed = (p: number) =>
      bricks.map((b) => brickAt(p, b.order, b.jitter).placed)
    expect(bricks.length).toBeGreaterThan(100)
    expect(Math.min(...placed(0))).toBe(1)
    expect(Math.min(...placed(0.986))).toBe(1)
    expect(Math.max(...placed(0.1))).toBe(0)
    const half = placed(0.5).filter((p) => p === 1).length / bricks.length
    expect(half).toBeGreaterThan(0.25)
    expect(half).toBeLessThan(0.75)
  })

  it("lays the same bridge every time", () => {
    expect(layBricks(createStage(1280, 800))).toEqual(
      layBricks(createStage(1280, 800))
    )
  })
})

describe("visitors", () => {
  it("come one at a time, Nessie first, and the troll turns up too", () => {
    const visitors = createVisitors()
    const seen: string[] = []
    let current = null
    for (let now = 0; now < 600_000; now += 100) {
      const v = visitors.update(now, true)
      if (v && v !== current) seen.push(v.kind)
      if (v && current && v !== current)
        throw new Error("two visitors back to back")
      current = v
    }
    expect(seen[0]).toBe("nessie")
    expect(new Set(seen)).toEqual(new Set(["nessie", "troll"]))
  })

  it("leave as soon as the bridge opens", () => {
    const visitors = createVisitors()
    for (let now = 0; now < 10_000; now += 100) visitors.update(now, true)
    expect(visitors.update(10_000, true)).not.toBeNull()
    expect(visitors.update(10_100, false)).toBeNull()
  })
})
