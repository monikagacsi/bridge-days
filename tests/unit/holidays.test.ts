import { existsSync } from "node:fs"
import { describe, expect, it } from "vitest"
import corrections from "@/data/source/corrections.json"
import {
  countries,
  defaultYear,
  getCountry,
  guessCountry,
  holidayMap,
  regionsOf,
  warningFor,
  YEARS,
} from "@/lib/holidays"
import confirmed from "../fixtures/confirmed-2027.json"
import spain from "../fixtures/spain-2027.json"
import uk from "../fixtures/uk-2027.json"

const dates = (code: string, region: string | null = null, year = 2027) =>
  [...holidayMap(code, region, year).keys()].filter((d) =>
    d.startsWith(String(year))
  )
const isWeekday = (iso: string) => ![0, 6].includes(new Date(iso).getUTCDay())

describe("countries", () => {
  it("offers 204 countries, sorted, each with a flag", () => {
    expect(countries).toHaveLength(204)
    const names = countries.map((c) => c.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")))
    for (const c of countries)
      expect(
        existsSync(`public/flags/${c.code.toLowerCase()}.svg`),
        c.code
      ).toBe(true)
  })

  it("has real, unique dates for every country, year and region", () => {
    for (const c of countries)
      for (const year of YEARS) {
        expect(c.holidays[year].length, `${c.code} ${year}`).toBeGreaterThan(0)
        const seen = new Set<string>()
        for (const h of c.holidays[year]) {
          const d = new Date(`${year}-${h.date}T00:00:00Z`)
          expect(d.toISOString().slice(5, 10), `${c.code} ${h.date}`).toBe(
            h.date
          )
          expect(h.name.trim()).not.toBe("")
          for (const scope of h.regions ?? ["*"]) {
            const key = `${h.date}/${scope}`
            expect(seen.has(key), `${c.code} ${year} ${key}`).toBe(false)
            seen.add(key)
          }
        }
      }
  })
})

describe("warnings", () => {
  it("shows none for exactly the 40 confirmed countries in 2027", () => {
    const clear = countries.filter((c) => !warningFor(c.code, 2027))
    expect(clear.map((c) => c.code).sort()).toEqual(
      Object.keys(confirmed).sort()
    )
    expect(clear).toHaveLength(40)
  })

  it("shows one for every country in 2028", () => {
    expect(countries.filter((c) => !warningFor(c.code, 2028))).toEqual([])
  })

  it.each([
    [
      "DZ",
      "Some Islamic holidays, such as Eid, seem to be missing for Algeria.",
    ],
    ["JP", "Some public holidays may be missing for Japan."],
    [
      "UA",
      "Public holidays aren’t automatic days off in Ukraine under martial law.",
    ],
    ["CH", "We haven’t confirmed Switzerland’s dates yet."],
  ])("gives the right reason for %s", (code, reason) => {
    expect(warningFor(code, 2027)).toBe(
      `${reason} Check with your employer before you book.`
    )
  })

  it("names the year when only that year is unconfirmed", () => {
    expect(warningFor("HU", 2028)).toBe(
      "We haven’t confirmed Hungary’s 2028 dates yet. They may still change. Check with your employer before you book."
    )
  })
})

describe("confirmed dates", () => {
  it.each(Object.keys(confirmed))("%s matches the checked record", (code) => {
    const record = confirmed[code as keyof typeof confirmed].holidays as {
      date: string
      region?: string
    }[]
    const nationwide = record.filter((h) => !h.region).map((h) => h.date)
    const moved = getCountry(code)!.moved?.[2027]?.rest ?? []
    expect(dates(code)).toEqual(
      [...new Set([...nationwide, ...moved.map((d) => `2027-${d}`)])].sort()
    )
  })

  it.each(Object.entries(spain.regions))(
    "Spain, %s: weekday holidays match the official table",
    (region, official) => {
      expect(dates("ES", region).filter(isWeekday)).toEqual(
        [...official].sort()
      )
    }
  )

  it.each(Object.entries(uk.regions))(
    "United Kingdom, %s: matches GOV.UK",
    (region, official) => {
      expect(dates("GB", region)).toEqual([...official].sort())
    }
  )

  it.each(corrections.fixes)(
    "keeps the correction: $country $year $action $date",
    (fix) => {
      const region = "region" in fix ? (fix.region as string) : null
      const list = dates(fix.country, region, fix.year)
      const day = `${fix.year}-${fix.date}`
      expect(fix.source).toBeTruthy()
      if (fix.action === "add") expect(list).toContain(day)
      else expect(list).not.toContain(day)
      if (fix.action === "move")
        expect(list).toContain(`${fix.year}-${(fix as { to: string }).to}`)
    }
  )

  it("has the dates that are easiest to get wrong", () => {
    expect(dates("HU")).toContain("2027-12-24")
    expect(dates("SK")).toEqual(
      expect.arrayContaining(["2027-05-08", "2027-09-15"])
    )
    expect(dates("GR")).not.toContain("2027-05-04")
    expect(getCountry("BY")!.moved![2027]).toMatchObject({
      rest: ["05-10"],
      work: ["05-08"],
    })
  })
})

describe("holidayMap", () => {
  it("includes the following January so breaks can cross New Year", () => {
    for (const year of YEARS)
      expect(holidayMap("HU", null, year).has(`${year + 1}-01-01`)).toBe(true)
  })

  it("adds a region's holidays only when it is chosen", () => {
    expect(dates("DE")).not.toContain("2027-01-06")
    expect(dates("DE", "BY")).toContain("2027-01-06")
  })
})

describe("regions", () => {
  it("lists regions only where holidays differ", () => {
    expect(regionsOf("HU")).toEqual([])
    expect(regionsOf("DE")).toHaveLength(16)
    expect(regionsOf("GB").map((r) => r.name)).toEqual([
      "England",
      "Northern Ireland",
      "Scotland",
      "Wales",
    ])
  })

  it("names every region instead of showing its code", () => {
    for (const c of countries)
      for (const r of regionsOf(c.code)) expect(r.name, c.code).not.toBe(r.code)
  })
})

describe("defaultYear", () => {
  it.each([
    [2026, 11, 27, 2027, 2027],
    [2027, 9, 31, 2027, 2027],
    [2027, 10, 1, 2028, 2028],
    [2026, 5, 1, 2027, 2026],
    [2029, 0, 1, 2028, 2029],
  ])("%i-%i-%i opens %i", (y, m, d, year, wanted) => {
    expect(defaultYear(new Date(y, m, d))).toEqual({ year, wanted })
  })
})

describe("guessCountry", () => {
  it.each([
    ["Europe/Budapest", "HU"],
    ["Europe/Kiev", "UA"],
    ["Europe/Kyiv", "UA"],
    ["Asia/Kolkata", null],
    ["Nowhere/Else", null],
  ])("%s", (zone, code) => {
    expect(guessCountry(zone)).toBe(code)
  })
})
