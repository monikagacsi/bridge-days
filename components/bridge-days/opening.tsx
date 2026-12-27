"use client"

import { CountryPicker } from "@/components/bridge-days/country-picker"
import { Flag } from "@/components/bridge-days/flag"
import { getCountry, guessCountry } from "@/lib/holidays"

type Props = { year: number; onPick: (code: string) => void }

/** The first screen: a grey bridge, and nothing below until a country is chosen. */
export function Opening({ year, onPick }: Props) {
  const guess = guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone)
  return (
    <div className="opening">
      <div className="opening-question">
        <span>I work in</span>
        <CountryPicker value={null} year={year} onPick={onPick} />
      </div>
      {guess && (
        <button type="button" className="guess" onClick={() => onPick(guess)}>
          <span>Looks like</span> <Flag code={guess} />{" "}
          <span>{getCountry(guess)?.name}?</span> <b>Yes, use it</b>
        </button>
      )}
    </div>
  )
}
