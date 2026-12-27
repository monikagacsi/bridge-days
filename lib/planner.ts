import type { Moved } from "@/lib/holidays"

const DAY = 86_400_000
/** Days past 31 December that a break may run into. */
const LOOKAHEAD = 10
/** Longest gap of workdays one break may fill. */
const LONGEST_FILL = 9
/** Slightly above 1, so a PTO day must earn more than the day itself. */
const DAY_COST = 1.1
/** Settles ties the same way every time, without changing which plan wins. */
const TIE_BREAK = 1e-5

export type Day = {
  iso: string
  /** 0 to 11 */
  month: number
  dayOfMonth: number
  /** ISO weekday, Monday is 1 */
  weekday: number
  inYear: boolean
  /** Falls on this country's weekend, even if it is a workday this time */
  weekendDay: boolean
  workingWeekend: boolean
  movedRest: boolean
  holiday?: string
  off: boolean
}

export type Break = { start: string; end: string; length: number; cost: number }

export type Plan = {
  year: number
  days: Day[]
  breaks: Break[]
  suggested: Set<string>
  /** PTO days that no bridge could use */
  unused: number
}

export type PlanInput = {
  year: number
  /** ISO date to holiday name */
  holidays: Map<string, string>
  weekend: number[]
  moved?: Moved
  budget: number
  /** ISO date; nothing before it is suggested */
  today: string
}

/** A stretch of consecutive days off, as indexes into the day list. */
type Run = { start: number; end: number; hasHoliday: boolean }
type Span = { start: number; end: number; cost: number }

function listDays({ year, holidays, weekend, moved }: PlanInput): Day[] {
  const work = new Set(moved?.work.map((d) => `${year}-${d}`))
  const rest = new Set(moved?.rest.map((d) => `${year}-${d}`))
  const last = Date.UTC(year, 11, 31)
  const days: Day[] = []
  for (let t = Date.UTC(year, 0, 1); t <= last + LOOKAHEAD * DAY; t += DAY) {
    const date = new Date(t)
    const iso = date.toISOString().slice(0, 10)
    const weekday = date.getUTCDay() || 7
    const weekendDay = weekend.includes(weekday)
    const workingWeekend = work.has(iso)
    const holiday = holidays.get(iso)
    days.push({
      iso,
      month: date.getUTCMonth(),
      dayOfMonth: date.getUTCDate(),
      weekday,
      inYear: t <= last,
      weekendDay,
      workingWeekend,
      movedRest: rest.has(iso),
      holiday,
      off: holiday !== undefined || (weekendDay && !workingWeekend),
    })
  }
  return days
}

function findRuns(days: Day[]): Run[] {
  const runs: Run[] = []
  days.forEach((day, i) => {
    if (!day.off) return
    let run = runs[runs.length - 1]
    if (run?.end === i - 1) run.end = i
    else runs.push((run = { start: i, end: i, hasHoliday: false }))
    if (day.holiday && !day.weekendDay) run.hasHoliday = true
  })
  return runs
}

/**
 * Picks the best set of non-overlapping breaks that each fill every workday
 * between two or more runs of days off and contain a weekday holiday.
 * best[j][b] is the best result using the first j runs and b PTO days.
 */
function fillGaps(
  runs: Run[],
  canTake: (i: number) => boolean,
  budget: number
) {
  type Best = { value: number; spans: Span[] }
  const best: Best[][] = [
    Array.from({ length: budget + 1 }, () => ({ value: 0, spans: [] })),
  ]
  for (let j = 1; j <= runs.length; j++) {
    const options: Span[] = []
    let { hasHoliday } = runs[j - 1]
    let cost = 0
    gaps: for (let i = j - 1; i >= 1; i--) {
      for (let d = runs[i - 1].end + 1; d < runs[i].start; d++) {
        cost++
        if (cost > Math.min(budget, LONGEST_FILL) || !canTake(d)) break gaps
      }
      hasHoliday ||= runs[i - 1].hasHoliday
      if (hasHoliday) options.push({ start: i - 1, end: j - 1, cost })
    }
    best[j] = best[j - 1].map((skip, b) => {
      let winner = skip
      for (const o of options) {
        if (o.cost > b) continue
        const span = {
          start: runs[o.start].start,
          end: runs[o.end].end,
          cost: o.cost,
        }
        const before = best[o.start][b - o.cost]
        const value =
          before.value +
          (span.end - span.start + 1) -
          o.cost * DAY_COST +
          span.start * TIE_BREAK
        if (value > winner.value)
          winner = { value, spans: [...before.spans, span] }
      }
      return winner
    })
  }
  return best[runs.length][budget].spans.map((s) => ({ ...s }))
}

/**
 * Spends leftover PTO on the remaining long weekends, one day each,
 * starting with the one furthest from any break already planned.
 */
function stretchWeekends(
  runs: Run[],
  canTake: (i: number) => boolean,
  spans: Span[],
  left: number
) {
  const free = runs
    .filter((r) => r.hasHoliday && r.end - r.start >= 2 && canTake(r.end + 1))
    .map((r) => {
      const next = runs.find((n) => n.start === r.end + 2)
      return { start: r.start, end: next?.end ?? r.end + 1, cost: 1 }
    })
  while (left > 0) {
    const distance = (s: Span) =>
      Math.min(...spans.map((x) => Math.abs(x.start - s.start)), 400)
    const next = free
      .filter((s) =>
        spans.every((x) => x.start > s.end + 1 || x.end < s.start - 1)
      )
      .sort((a, b) => distance(b) - distance(a) || a.start - b.start)[0]
    if (!next) break
    spans.push(next)
    left--
  }
}

export function planYear(input: PlanInput): Plan {
  const { year, budget, today } = input
  const days = listDays(input)
  const runs = findRuns(days)
  const canTake = (i: number) => {
    const day = days[i]
    return day !== undefined && day.inYear && !day.off && day.iso >= today
  }

  const spans = fillGaps(runs, canTake, budget)
  stretchWeekends(
    runs,
    canTake,
    spans,
    budget - spans.reduce((n, s) => n + s.cost, 0)
  )
  spans.sort((a, b) => a.start - b.start)

  const suggested = new Set<string>()
  for (const span of spans)
    for (let i = span.start; i <= span.end; i++)
      if (!days[i].off) suggested.add(days[i].iso)

  return {
    year,
    days,
    breaks: spans.map((s) => ({
      start: days[s.start].iso,
      end: days[s.end].iso,
      length: s.end - s.start + 1,
      cost: s.cost,
    })),
    suggested,
    unused: budget - suggested.size,
  }
}
