import data from "@/data/holidays.json"
import zones from "@/data/source/timezones.json"

export type Holiday = { date: string; name: string; regions?: string[] }
export type Moved = { rest: string[]; work: string[] }
export type Region = { code: string; name: string }
type Reason = "islamic" | "incomplete" | "law" | "unconfirmed"

export type Country = {
  code: string
  name: string
  /** Dates are "MM-DD". The year after the last one offered holds January only. */
  holidays: Record<number, Holiday[]>
  regions?: Record<string, string>
  /** ISO weekdays, Monday is 1. Saturday and Sunday unless given. */
  weekend?: number[]
  /** Rest days moved to a weekday, and the weekend days worked in exchange. */
  moved?: Record<number, Moved>
  reason?: Reason
  confirmed: number[]
}

export const YEARS: number[] = data.years

/** The day a confirmed year's dates were checked, as an ISO date. */
export const checkedOn = data.checkedOn as Record<string, string>

const byCode = new Map(
  Object.entries(data.countries).map(([code, country]) => [
    code,
    { code, ...country } as unknown as Country,
  ])
)

export const countries = [...byCode.values()].sort((a, b) =>
  a.name.localeCompare(b.name, "en")
)

export const getCountry = (code: string) => byCode.get(code)

export const weekendOf = (code: string) => getCountry(code)?.weekend ?? [6, 7]

export function regionsOf(code: string): Region[] {
  return Object.entries(getCountry(code)?.regions ?? {})
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
}

/** Every public holiday and moved rest day, by ISO date, plus next January. */
export function holidayMap(code: string, region: string | null, year: number) {
  const country = getCountry(code)
  const days: [string, string][] = []
  for (const y of [year, year + 1]) {
    for (const h of country?.holidays[y] ?? [])
      if (!h.regions || (region && h.regions.includes(region)))
        days.push([`${y}-${h.date}`, h.name])
    for (const date of country?.moved?.[y]?.rest ?? [])
      days.push([`${y}-${date}`, "Moved rest day"])
  }
  return new Map(days.sort(([a], [b]) => (a < b ? -1 : 1)))
}

const ADVICE = "Check with your employer before you book."

export function warningFor(code: string, year: number): string | null {
  const country = getCountry(code)
  if (!country || country.confirmed.includes(year)) return null
  const { name } = country
  if (country.confirmed.length)
    return `We haven’t confirmed ${name}’s ${year} dates yet. They may still change. ${ADVICE}`
  const reason = {
    islamic: `Some Islamic holidays, such as Eid, seem to be missing for ${name}.`,
    incomplete: `Some public holidays may be missing for ${name}.`,
    law: `Public holidays aren’t automatic days off in ${name} under martial law.`,
    unconfirmed: `We haven’t confirmed ${name}’s dates yet.`,
  }[country.reason ?? "unconfirmed"]
  return `${reason} ${ADVICE}`
}

/** Next year from 1 November, limited to the years we have. */
export function defaultYear(now: Date) {
  const wanted = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0)
  const year = Math.min(Math.max(wanted, YEARS[0]), YEARS[YEARS.length - 1])
  return { year, wanted }
}

export function guessCountry(timeZone: string): string | null {
  return (zones as Record<string, string>)[timeZone] ?? null
}
