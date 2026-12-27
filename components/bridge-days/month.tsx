"use client"

import { memo, useEffect, useLayoutEffect, useRef } from "react"
import { longDate, MONTHS } from "@/lib/dates"
import type { Break, Day } from "@/lib/planner"

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
/** Taller than this and a label would push the day out of shape. */
const TALLEST_LABEL = 44

type Props = {
  month: number
  days: Day[]
  breaks: Break[]
  suggested: ReadonlySet<string>
  /** The selected days of this month, joined, so other months don't redraw. */
  selected: string
  compact: boolean
  onToggle: (iso: string) => void
}

/**
 * Names sit inside the days only when every label in the month fits.
 * Otherwise the whole month switches to a list, so nothing is ever cut off.
 */
function fitLabels(section: HTMLElement) {
  section.removeAttribute("data-listed")
  const cut = [...section.querySelectorAll<HTMLElement>(".day-label")].some(
    (label) =>
      label.offsetWidth === 0 ||
      label.scrollWidth > label.clientWidth ||
      label.offsetHeight > TALLEST_LABEL
  )
  if (cut) section.setAttribute("data-listed", "")
}

export const Month = memo(function Month(props: Props) {
  const { month, days, breaks, suggested, compact, onToggle } = props
  const section = useRef<HTMLElement>(null)
  const selected = new Set(props.selected.split(","))

  useLayoutEffect(() => {
    if (!compact && section.current) fitLabels(section.current)
  })

  useEffect(() => {
    const element = section.current
    if (compact || !element) return
    let width = element.clientWidth
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return
      width = element.clientWidth
      fitLabels(element)
    })
    observer.observe(element)
    let current = true
    document.fonts.ready.then(() => current && fitLabels(element))
    return () => {
      current = false
      observer.disconnect()
    }
  }, [compact])

  const name = MONTHS[month]
  const holidays = days.filter((d) => d.holiday)
  return (
    <section className="month" ref={section} aria-labelledby={`month-${month}`}>
      <div>
        <h2 id={`month-${month}`}>{name}</h2>
        {!compact && (
          <>
            {breaks.map((b) => (
              <p className="break" key={b.start}>
                <b>
                  {longDate(b.start)} to {longDate(b.end)}
                </b>
                {b.length} days off for {b.cost} PTO
              </p>
            ))}
            {holidays.length > 0 && (
              <ul className="holiday-list">
                {holidays.map((d) => (
                  <li key={d.iso}>
                    <b>{d.dayOfMonth}</b>
                    {d.holiday}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <div className="grid">
        {WEEKDAYS.map((weekday) => (
          <div className="weekday" key={weekday} aria-hidden>
            {compact ? weekday[0] : weekday}
          </div>
        ))}
        {days.map((day) => (
          <DayCell
            key={day.iso}
            day={day}
            monthName={name}
            suggested={suggested.has(day.iso)}
            selected={selected.has(day.iso)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </section>
  )
})

type CellProps = {
  day: Day
  monthName: string
  suggested: boolean
  selected: boolean
  onToggle: (iso: string) => void
}

function DayCell({ day, monthName, suggested, selected, onToggle }: CellProps) {
  const style = { gridColumn: day.weekday }
  if (day.off) {
    const label = day.holiday ?? "Weekend"
    return (
      <div
        className={`day ${day.holiday ? "holiday" : "weekend"}`}
        style={style}
        title={day.holiday}
        data-date={day.iso}
      >
        <span aria-hidden>{day.dayOfMonth}</span>
        {day.holiday && (
          <span className="day-label" aria-hidden>
            {day.holiday}
          </span>
        )}
        <span className="sr-only">{`${day.dayOfMonth} ${monthName}, ${label}`}</span>
      </div>
    )
  }
  const state = selected
    ? "Selected"
    : suggested
      ? "Suggested"
      : day.workingWeekend
        ? "Working day"
        : ""
  const kind = selected ? "selected" : suggested ? "suggested" : ""
  return (
    <button
      type="button"
      className={`day ${kind} ${day.workingWeekend ? "working" : ""}`}
      style={style}
      data-date={day.iso}
      aria-pressed={selected}
      aria-label={[
        `${day.dayOfMonth} ${monthName}`,
        suggested && "Suggested",
        day.workingWeekend && "Working day",
      ]
        .filter(Boolean)
        .join(", ")}
      onClick={() => onToggle(day.iso)}
    >
      {day.dayOfMonth}
      {state && <span className="day-label">{state}</span>}
    </button>
  )
}
