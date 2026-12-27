"use client"

import { MinusIcon, PlusIcon } from "@phosphor-icons/react"
import { useState } from "react"
import { CountryPicker } from "@/components/bridge-days/country-picker"
import { regionsOf, YEARS } from "@/lib/holidays"

export const MAX_PTO = 40
const clamp = (n: number) => Math.min(MAX_PTO, Math.max(0, n))

type Props = {
  country: string
  region: string | null
  year: number
  budget: number
  focusCountry: boolean
  onCountry: (code: string) => void
  onRegion: (code: string | null) => void
  onYear: (year: number) => void
  onBudget: (days: number) => void
}

export function Controls(props: Props) {
  const regions = regionsOf(props.country)
  return (
    <div className="controls">
      <CountryPicker
        value={props.country}
        year={props.year}
        onPick={props.onCountry}
        focusOnMount={props.focusCountry}
      />
      {regions.length > 0 && (
        <select
          className="control region"
          aria-label="Region"
          value={props.region ?? ""}
          onChange={(event) => props.onRegion(event.target.value || null)}
        >
          <option value="">Nationwide only</option>
          {regions.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>
      )}
      <select
        className="control"
        aria-label="Year"
        value={props.year}
        onChange={(event) => props.onYear(Number(event.target.value))}
      >
        {YEARS.map((year) => (
          <option key={year}>{year}</option>
        ))}
      </select>
      <PtoField value={props.budget} onChange={props.onBudget} />
    </div>
  )
}

function PtoField({
  value,
  onChange,
}: {
  value: number
  onChange: (n: number) => void
}) {
  // Holds the text only while it differs from the number, such as an empty box.
  const [draft, setDraft] = useState<string | null>(null)

  const step = (by: number) => {
    setDraft(null)
    onChange(clamp(value + by))
  }
  return (
    <div className="control pto" role="group" aria-label="PTO days">
      <button
        type="button"
        aria-label="One day less"
        disabled={value === 0}
        onClick={() => step(-1)}
      >
        <MinusIcon weight="bold" aria-hidden />
      </button>
      <label>
        <input
          inputMode="numeric"
          aria-label="PTO days to use"
          autoComplete="off"
          value={draft ?? value}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 3)
            if (digits) onChange(clamp(Number(digits)))
            setDraft(digits === "" ? "" : null)
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            const by = { ArrowUp: 1, ArrowDown: -1 }[event.key]
            if (!by) return
            event.preventDefault()
            step(by)
          }}
        />
        <span aria-hidden>PTO</span>
      </label>
      <button
        type="button"
        aria-label="One day more"
        disabled={value === MAX_PTO}
        onClick={() => step(1)}
      >
        <PlusIcon weight="bold" aria-hidden />
      </button>
    </div>
  )
}
