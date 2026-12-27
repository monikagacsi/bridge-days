import type { Plan } from "@/lib/planner"

export type Counters = {
  weekendDays: number
  publicHolidays: number
  onWeekend: number
  onWeekdays: number
  suggested: number
  selected: number
}

/** Moved rest days are days off, but not public holidays of their own. */
export function countDays(plan: Plan, selected: ReadonlySet<string>): Counters {
  const days = plan.days.filter((d) => d.inYear)
  const holidays = days.filter((d) => d.holiday && !d.movedRest)
  const onWeekend = holidays.filter((d) => d.weekendDay).length
  return {
    weekendDays: days.filter((d) => d.weekendDay && !d.workingWeekend).length,
    publicHolidays: holidays.length,
    onWeekend,
    onWeekdays: holidays.length - onWeekend,
    suggested: plan.suggested.size,
    selected: selected.size,
  }
}
