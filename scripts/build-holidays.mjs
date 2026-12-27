/**
 * Builds data/holidays.json from Nager.Date plus data/source/corrections.json.
 *
 * Yearly update: add the new year to YEARS, check its dates, record the
 * confirmed countries and fixes in corrections.json, then run
 * `npm run data` followed by `npm test`.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"

const YEARS = [2027, 2028]
const root = new URL("../", import.meta.url)
const load = async (path) =>
  JSON.parse(await readFile(new URL(path, root), "utf8"))

const names = await load("data/source/countries.json")
const regionNames = await load("data/source/regions.json")
const { confirmed, reasons, weekends, moved, fixes } = await load(
  "data/source/corrections.json"
)

async function fetchYear(year, code) {
  const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) })
      if (!response.ok) throw new Error(`${response.status}`)
      return await response.json()
    } catch (error) {
      if (attempt === 4) throw new Error(`${url}: ${error.message}`)
      await new Promise((done) => setTimeout(done, attempt * 500))
    }
  }
}

/** One entry per date and scope; two holidays on one day share a label. */
function build(raw, code, year) {
  const scopes = new Map()
  const put = (region, date, name) => {
    const days = scopes.get(region) ?? scopes.set(region, new Map()).get(region)
    const label = name.replace(/ \((Moldova|Tentative Date)\)/g, "")
    const existing = days.get(date)
    if (!existing) days.set(date, label)
    else if (!existing.split(" / ").includes(label))
      days.set(date, `${existing} / ${label}`)
  }
  for (const h of raw) {
    if (!h.types.includes("Public")) continue
    const regions = h.global
      ? ["*"]
      : h.counties.map((c) => c.slice(c.indexOf("-") + 1))
    for (const region of regions) put(region, h.date.slice(5), h.name)
  }
  for (const fix of fixes.filter(
    (f) => f.country === code && f.year === year
  )) {
    const region = fix.region ?? "*"
    const days = scopes.get(region)
    if (fix.action === "add") {
      days.delete(fix.date)
      put(region, fix.date, fix.name)
      continue
    }
    if (!days?.has(fix.date))
      throw new Error(`Fix no longer applies: ${JSON.stringify(fix)}`)
    if (fix.action === "move") put(region, fix.to, days.get(fix.date))
    days.delete(fix.date)
  }

  const nationwide = scopes.get("*") ?? new Map()
  const entries = new Map()
  for (const [region, days] of scopes)
    for (const [date, name] of days) {
      if (region !== "*" && nationwide.has(date)) continue
      const key = `${date}|${name}`
      const entry = entries.get(key) ?? { date, name }
      if (region !== "*")
        entry.regions = [...(entry.regions ?? []), region].sort()
      entries.set(key, entry)
    }
  return [...entries.values()].sort((a, b) =>
    a.date + a.name < b.date + b.name ? -1 : 1
  )
}

const january = YEARS.at(-1) + 1
const codes = Object.keys(names)
const result = {}

async function worker() {
  for (let code = codes.shift(); code; code = codes.shift()) {
    const holidays = {}
    for (const year of [...YEARS, january])
      holidays[year] = build(await fetchYear(year, code), code, year)
    holidays[january] = holidays[january].filter((h) =>
      h.date.startsWith("01-")
    )
    const used = new Set(
      YEARS.flatMap((y) => holidays[y]).flatMap((h) => h.regions ?? [])
    )
    result[code] = {
      name: names[code],
      holidays,
      ...(used.size && {
        regions: Object.fromEntries(
          [...used].map((r) => [r, regionNames[`${code}-${r}`] ?? r])
        ),
      }),
      ...(weekends[code] && { weekend: weekends[code] }),
      ...(moved[code] && {
        moved: Object.fromEntries(
          Object.entries(moved[code]).map(([y, m]) => [
            y,
            { rest: m.rest, work: m.work },
          ])
        ),
      }),
      ...(reasons[code] && { reason: reasons[code] }),
      confirmed: YEARS.filter((y) => confirmed[y]?.countries.includes(code)),
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker))

const countries = Object.fromEntries(
  Object.entries(result).sort(([a], [b]) => (a < b ? -1 : 1))
)
await writeFile(
  new URL("data/holidays.json", root),
  JSON.stringify({
    years: YEARS,
    checkedOn: Object.fromEntries(
      Object.entries(confirmed).map(([year, c]) => [year, c.checkedOn])
    ),
    countries,
  }) + "\n"
)

await mkdir(new URL("public/flags/", root), { recursive: true })
await Promise.all(
  Object.keys(countries).map((code) => {
    const file = `${code.toLowerCase()}.svg`
    return copyFile(
      new URL(`node_modules/flag-icons/flags/4x3/${file}`, root),
      new URL(`public/flags/${file}`, root)
    )
  })
)
console.log(
  `Wrote ${Object.keys(countries).length} countries for ${YEARS.join(", ")}`
)
