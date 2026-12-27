import { longDate } from "@/lib/dates"
import type { Counters } from "@/lib/counters"
import { checkedOn, getCountry, warningFor } from "@/lib/holidays"

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

type Props = { counters: Counters; country: string; year: number }

export function Ending({ counters: c, country, year }: Props) {
  const tiles = [
    {
      kind: "weekend",
      value: c.weekendDays,
      label: plural(c.weekendDays, "weekend day", "weekend days"),
    },
    {
      kind: "holiday",
      value: c.publicHolidays,
      label: plural(c.publicHolidays, "public holiday", "public holidays"),
      note:
        c.onWeekend > 0 &&
        `${c.onWeekend} ${plural(c.onWeekend, "falls", "fall")} on a weekend`,
    },
    {
      kind: "holiday",
      value: c.onWeekdays,
      label: plural(
        c.onWeekdays,
        "holiday on a weekday",
        "holidays on weekdays"
      ),
    },
    {
      kind: "suggested",
      value: c.suggested,
      label: plural(c.suggested, "suggested day", "suggested days"),
    },
    {
      kind: "selected",
      value: c.selected,
      label: plural(c.selected, "day you selected", "days you selected"),
    },
  ]
  const checked = !warningFor(country, year) && checkedOn[year]
  return (
    <section className="ending" aria-labelledby="ending-title">
      <h2 id="ending-title">And the bridge holds.</h2>
      <dl className="counters">
        {tiles.map((t) => (
          <div key={t.label} className={t.kind} data-counter={t.label}>
            <dt>
              {t.label}
              {t.note && <span>{t.note}</span>}
            </dt>
            <dd>{t.value}</dd>
          </div>
        ))}
      </dl>
      <p className="credit">
        Holiday dates come from <a href="https://date.nager.at">Nager.Date</a>,
        with our own corrections.
        {checked &&
          ` ${getCountry(country)?.name}’s ${year} dates were checked on ${longDate(checked)} ${checked.slice(0, 4)}.`}
      </p>
    </section>
  )
}
