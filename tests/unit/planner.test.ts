import { describe, expect, it } from "vitest"
import {
  countries,
  getCountry,
  holidayMap,
  regionsOf,
  weekendOf,
  YEARS,
} from "@/lib/holidays"
import { planYear, type Plan } from "@/lib/planner"

const plan = (
  code: string,
  budget: number,
  year = 2027,
  region: string | null = null,
  today = "2026-12-27"
) =>
  planYear({
    year,
    holidays: holidayMap(code, region, year),
    weekend: weekendOf(code),
    moved: getCountry(code)!.moved?.[year],
    budget,
    today,
  })
const daysOff = (p: Plan) => p.breaks.reduce((sum, b) => sum + b.length, 0)
const COST = 1.1
const value = (p: Plan) =>
  p.breaks.reduce((sum, b) => sum + b.length - COST * b.cost, 0)

/** Tries every combination of breaks that fill whole gaps around a weekday holiday. */
function bestByTryingEverything(p: Plan, budget: number, year: number) {
  const { days } = p
  const options: { s: number; e: number; cost: number }[] = []
  for (let s = 0; s < days.length; s++) {
    if (!days[s].off || days[s - 1]?.off) continue
    let cost = 0
    let holiday = false
    for (let e = s; e < days.length; e++) {
      const d = days[e]
      if (!d.off) {
        cost++
        if (!d.iso.startsWith(String(year)) || cost > budget) break
      }
      if (d.holiday && !d.weekendDay) holiday = true
      if (d.off && !days[e + 1]?.off && cost && holiday)
        options.push({ s, e, cost })
    }
  }
  const search = (from: number, left: number): number => {
    let best = 0
    options.forEach((o) => {
      if (o.s >= from && o.cost <= left)
        best = Math.max(
          best,
          o.e - o.s + 1 - COST * o.cost + search(o.e + 1, left - o.cost)
        )
    })
    return best
  }
  return search(0, budget)
}

describe("known answers", () => {
  it("Hungary 2027: 10 PTO days become 27 days off in 4 breaks", () => {
    const p = plan("HU", 10)
    expect(p.breaks).toEqual([
      { start: "2027-01-01", end: "2027-01-04", length: 4, cost: 1 },
      { start: "2027-03-26", end: "2027-04-04", length: 10, cost: 4 },
      { start: "2027-08-20", end: "2027-08-23", length: 4, cost: 1 },
      { start: "2027-12-18", end: "2027-12-26", length: 9, cost: 4 },
    ])
    expect(p.unused).toBe(0)
  })

  it("Austria 2027: one PTO day bridges Ascension Thursday to the weekend", () => {
    const p = plan("AT", 1)
    expect(p.breaks).toHaveLength(1)
    expect(p.breaks[0]).toMatchObject({ length: 4, cost: 1 })
    expect(["2027-05-07", "2027-05-28", "2027-10-25"]).toContain(
      [...p.suggested][0]
    )
  })

  it("Bavaria has more to bridge than Germany as a whole", () => {
    expect(daysOff(plan("DE", 10, 2027, "BY"))).toBeGreaterThan(
      daysOff(plan("DE", 10))
    )
  })

  it("Belarus 2027: Saturday 8 May is a workday and Monday 10 May is off", () => {
    const by = Object.fromEntries(plan("BY", 0).days.map((d) => [d.iso, d]))
    expect(by["2027-05-08"]).toMatchObject({ off: false, workingWeekend: true })
    expect(by["2027-05-10"]).toMatchObject({ off: true, movedRest: true })
  })

  it("Algeria uses its Friday and Saturday weekend", () => {
    const dz = Object.fromEntries(plan("DZ", 0).days.map((d) => [d.iso, d]))
    expect(dz["2027-01-08"].off).toBe(true)
    expect(dz["2027-01-10"].off).toBe(false)
  })

  it("lets a break run into the next year without spending next year's PTO", () => {
    const p = planYear({
      year: 2027,
      holidays: new Map([
        ["2027-12-29", "Holiday"],
        ["2028-01-03", "Holiday"],
      ]),
      weekend: [6, 7],
      budget: 2,
      today: "2027-01-01",
    })
    expect(p.breaks).toEqual([
      { start: "2027-12-29", end: "2028-01-03", length: 6, cost: 2 },
    ])
  })

  it("handles 29 February", () => {
    const p = plan("HU", 0, 2028)
    expect(p.days.filter((d) => d.inYear)).toHaveLength(366)
    expect(p.days.some((d) => d.iso === "2028-02-29")).toBe(true)
  })
})

describe("past dates", () => {
  it("never suggests a day before today", () => {
    const p = plan("HU", 20, 2027, null, "2027-08-22")
    expect(p.suggested.size).toBeGreaterThan(0)
    for (const day of p.suggested) expect(day >= "2027-08-22").toBe(true)
  })

  it("suggests nothing once the year is over", () => {
    const p = plan("HU", 20, 2027, null, "2028-01-01")
    expect(p.breaks).toEqual([])
    expect(p.unused).toBe(20)
  })
})

describe("rules that hold everywhere", () => {
  it("for every country, region and year", () => {
    for (const { code } of countries)
      for (const year of YEARS)
        for (const region of [null, ...regionsOf(code).map((r) => r.code)])
          for (const budget of [0, 1, 7, 20, 40]) {
            const p = plan(code, budget, year, region)
            const label = `${code} ${region} ${year} ${budget}`
            const byIso = new Map(p.days.map((d, i) => [d.iso, i]))
            expect(p.suggested.size + p.unused, label).toBe(budget)
            expect(
              p.breaks.reduce((n, b) => n + b.cost, 0),
              label
            ).toBe(p.suggested.size)
            for (const iso of p.suggested) {
              const d = p.days[byIso.get(iso)!]
              expect(d.off || !d.inYear, `${label} ${iso}`).toBe(false)
            }
            let previousEnd = -2
            for (const b of p.breaks) {
              const s = byIso.get(b.start)!
              const e = byIso.get(b.end)!
              const inside = p.days.slice(s, e + 1)
              expect(s, `${label} overlaps`).toBeGreaterThan(previousEnd + 1)
              expect(b.cost, label).toBeGreaterThan(0)
              expect(b.length, label).toBe(e - s + 1)
              expect(
                inside.every((d) => d.off || p.suggested.has(d.iso)),
                label
              ).toBe(true)
              expect(
                inside.some((d) => d.holiday && !d.weekendDay),
                label
              ).toBe(true)
              expect(p.days[e + 1]?.off ?? false, `${label} stops short`).toBe(
                false
              )
              previousEnd = e
            }
          }
  })

  it("is at least as good as trying every combination, for small budgets", () => {
    for (const { code } of countries)
      for (const budget of [1, 2, 3, 4]) {
        const p = plan(code, budget)
        expect(value(p), `${code} ${budget}`).toBeGreaterThanOrEqual(
          bestByTryingEverything(p, budget, 2027) - 1e-6
        )
      }
  })

  it("gives the same answer every time", () => {
    expect(plan("PL", 20)).toEqual(plan("PL", 20))
  })
})
