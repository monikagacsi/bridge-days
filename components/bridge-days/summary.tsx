import { Warning } from "@/components/bridge-days/warning"
import type { Plan } from "@/lib/planner"

const count = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`

export function headline({ breaks, suggested, unused, year }: Plan) {
  if (breaks.length === 0)
    return unused === 0
      ? "Add a PTO day to see your first bridge."
      : `There are no bridge days left in ${year}.`
  const total = breaks.reduce((sum, b) => sum + b.length, 0)
  const become = suggested.size === 1 ? "becomes" : "become"
  const main = `${count(suggested.size, "PTO day")} ${become} ${total} days off, in ${count(breaks.length, "break")}.`
  return unused
    ? `${main} ${count(unused, "day")} left to use as you like.`
    : main
}

type Props = {
  plan: Plan
  warning: string | null
  allSelected: boolean
  onSelectAll: () => void
  onClear: () => void
}

export function Summary({
  plan,
  warning,
  allSelected,
  onSelectAll,
  onClear,
}: Props) {
  return (
    <section className="summary" aria-label="Your best breaks">
      <p className="headline" aria-live="polite">
        {headline(plan)}
      </p>
      {warning && <Warning>{warning}</Warning>}
      {plan.suggested.size > 0 && (
        <button
          type="button"
          className="select-all"
          onClick={allSelected ? onClear : onSelectAll}
        >
          {allSelected ? "Clear selected days" : "Select all suggested days"}
        </button>
      )}
    </section>
  )
}
