import { describe, expect, it } from "vitest"
import { countDays } from "@/lib/counters"
import {
  countries,
  getCountry,
  holidayMap,
  weekendOf,
  YEARS,
} from "@/lib/holidays"
import { planYear } from "@/lib/planner"

const make = (code: string, year: number, budget = 20) =>
  planYear({
    year,
    holidays: holidayMap(code, null, year),
    weekend: weekendOf(code),
    moved: getCountry(code)!.moved?.[year],
    budget,
    today: "2026-12-27",
  })

describe("countDays", () => {
  it("Hungary 2027", () => {
    expect(countDays(make("HU", 2027, 10), new Set(["2027-03-30"]))).toEqual({
      weekendDays: 104,
      publicHolidays: 14,
      onWeekend: 6,
      onWeekdays: 8,
      suggested: 10,
      selected: 1,
    })
  })

  it("matches a separate count from the raw data, for every country and year", () => {
    for (const { code, holidays, moved } of countries)
      for (const year of YEARS) {
        const weekend = weekendOf(code)
        const weekday = (iso: string) => new Date(iso).getUTCDay() || 7
        const work = moved?.[year]?.work.length ?? 0
        let weekendDays = -work
        for (
          let d = new Date(Date.UTC(year, 0, 1));
          d.getUTCFullYear() === year;
          d.setUTCDate(d.getUTCDate() + 1)
        )
          if (weekend.includes(d.getUTCDay() || 7)) weekendDays++
        const unique = [
          ...new Set(
            holidays[year]
              .filter((h) => !h.regions)
              .map((h) => `${year}-${h.date}`)
          ),
        ]
        const onWeekend = unique.filter((iso) =>
          weekend.includes(weekday(iso))
        ).length
        expect(
          countDays(make(code, year), new Set()),
          `${code} ${year}`
        ).toMatchObject({
          weekendDays,
          publicHolidays: unique.length,
          onWeekend,
          onWeekdays: unique.length - onWeekend,
        })
      }
  })
})
