"use client"

import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type Ref,
} from "react"
import { Bridge } from "@/components/bridge-days/bridge"
import { Controls } from "@/components/bridge-days/controls"
import { Ending } from "@/components/bridge-days/ending"
import { Legend, type View } from "@/components/bridge-days/legend"
import { Month } from "@/components/bridge-days/month"
import { Opening } from "@/components/bridge-days/opening"
import { Summary } from "@/components/bridge-days/summary"
import { Warning } from "@/components/bridge-days/warning"
import { countDays } from "@/lib/counters"
import { localIso, MONTHS } from "@/lib/dates"
import {
  defaultYear,
  getCountry,
  holidayMap,
  warningFor,
  weekendOf,
} from "@/lib/holidays"
import { planYear } from "@/lib/planner"
import { readSaved, writeSaved } from "@/lib/storage"

const DEFAULT_PTO = 20
const NONE: ReadonlySet<string> = new Set()
const never = () => () => {}

/** The date, time zone and saved country only exist in the browser. */
export function BridgeDays() {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false
  )
  return inBrowser ? (
    <Site />
  ) : (
    <main>
      <section className="hero">
        <Title />
      </section>
    </main>
  )
}

function Title({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div className="title" ref={ref}>
      <h1>Bridge Days</h1>
      <p>Find the best days to take off around public holidays.</p>
    </div>
  )
}

function Site() {
  const [now] = useState(() => new Date())
  const [saved] = useState(readSaved)
  const [opening] = useState(() => defaultYear(now))
  const [country, setCountry] = useState(saved.country)
  const [region, setRegion] = useState(saved.region)
  const [year, setYear] = useState(opening.year)
  const [budget, setBudget] = useState(DEFAULT_PTO)
  const [selected, setSelected] = useState(NONE)
  const [view, setView] = useState<View>("months")
  const firstVisit = !saved.country

  function pickCountry(code: string) {
    if (code === country) return
    setCountry(code)
    setRegion(null)
    setSelected(NONE)
    writeSaved({ country: code, region: null })
  }

  function pickRegion(code: string | null) {
    setRegion(code)
    setSelected(NONE)
    writeSaved({ country, region: code })
  }

  function pickYear(next: number) {
    setYear(next)
    setSelected(NONE)
  }

  const toggle = useCallback((iso: string) => {
    setSelected((current) => {
      const next = new Set(current)
      if (!next.delete(iso)) next.add(iso)
      return next
    })
  }, [])

  const plan = useMemo(
    () =>
      country
        ? planYear({
            year,
            holidays: holidayMap(country, region, year),
            weekend: weekendOf(country),
            moved: getCountry(country)?.moved?.[year],
            budget,
            today: localIso(now),
          })
        : null,
    [country, region, year, budget, now]
  )

  const months = useMemo(
    () =>
      plan &&
      MONTHS.map((_, month) => ({
        days: plan.days.filter((d) => d.inYear && d.month === month),
        breaks: plan.breaks.filter(
          (b) => Number(b.start.slice(5, 7)) === month + 1
        ),
      })),
    [plan]
  )

  // The year fills whatever height is left between the title and the bridge.
  const bar = useRef<HTMLDivElement>(null)
  const notice = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = document.documentElement
    const measure = () => {
      const height =
        (bar.current?.offsetHeight ?? 0) + (notice.current?.offsetHeight ?? 0)
      root.style.setProperty("--bar", `${height}px`)
      root.style.setProperty("--title", `${title.current?.offsetHeight ?? 0}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const { current } of [bar, notice, title])
      if (current) observer.observe(current)
    return () => observer.disconnect()
  }, [country])

  if (!country || !plan || !months)
    return (
      <>
        <Bridge painted={false} animate={false} />
        <main>
          <section className="hero">
            <Title />
            <Opening year={year} onPick={pickCountry} />
          </section>
        </main>
      </>
    )

  const warning = warningFor(country, year)
  const legend = (
    <Legend
      working={plan.days.some((d) => d.workingWeekend)}
      view={view}
      onView={setView}
    />
  )
  return (
    <>
      <Bridge painted animate={firstVisit} />
      <main>
        <div className="bar" ref={bar}>
          <Controls
            country={country}
            region={region}
            year={year}
            budget={budget}
            focusCountry={firstVisit}
            onCountry={pickCountry}
            onRegion={pickRegion}
            onYear={pickYear}
            onBudget={setBudget}
          />
          <div className="bar-legend">{legend}</div>
        </div>
        <div className="notice" ref={notice} role="status">
          {opening.wanted !== opening.year && year === opening.year && (
            <Warning>{`We don’t have ${opening.wanted} yet, so this is ${opening.year}.`}</Warning>
          )}
          {warning && <Warning>{warning}</Warning>}
        </div>
        <section className="hero">
          <Title ref={title} />
          <p className={`year ${firstVisit ? "year-drop" : ""}`}>{year}</p>
        </section>
        <div className="floating-legend">{legend}</div>
        <Summary
          plan={plan}
          warning={warning}
          allSelected={[...plan.suggested].every((iso) => selected.has(iso))}
          onSelectAll={() =>
            setSelected(new Set([...selected, ...plan.suggested]))
          }
          onClear={() => setSelected(NONE)}
        />
        <div className={view === "year" ? "months overview" : "months"}>
          {months.map(({ days, breaks }, month) => (
            <Month
              key={month}
              month={month}
              days={days}
              breaks={breaks}
              suggested={plan.suggested}
              selected={[...selected]
                .filter((iso) => Number(iso.slice(5, 7)) === month + 1)
                .sort()
                .join(",")}
              compact={view === "year"}
              onToggle={toggle}
            />
          ))}
        </div>
        <Ending
          counters={countDays(plan, selected)}
          country={country}
          year={year}
        />
      </main>
    </>
  )
}
