export type View = "months" | "year"

type Props = { working: boolean; view: View; onView: (view: View) => void }

export function Legend({ working, view, onView }: Props) {
  const items = [
    ["weekend", "Weekend"],
    ["holiday", "Public holiday"],
    ["suggested", "Suggested"],
    ["selected", "Selected"],
    ...(working ? [["working", "Working weekend"]] : []),
  ]
  return (
    <>
      <ul className="legend" aria-label="What the colours mean">
        {items.map(([kind, label]) => (
          <li key={kind}>
            <i className={`swatch ${kind}`} aria-hidden />
            {label}
          </li>
        ))}
      </ul>
      <div className="view" role="group" aria-label="Calendar view">
        <button
          type="button"
          aria-pressed={view === "months"}
          onClick={() => onView("months")}
        >
          Months
        </button>
        <button
          type="button"
          aria-pressed={view === "year"}
          onClick={() => onView("year")}
        >
          Whole year
        </button>
      </div>
    </>
  )
}
