import { getCountry, regionsOf } from "@/lib/holidays"

const KEY = "bridgeDays"

export type Saved = { country: string | null; region: string | null }

/** Reads the remembered place, ignoring anything that no longer exists. */
export function readSaved(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    if (typeof saved?.country !== "string" || !getCountry(saved.country))
      return { country: null, region: null }
    const region = regionsOf(saved.country).some((r) => r.code === saved.region)
      ? saved.region
      : null
    return { country: saved.country, region }
  } catch {
    return { country: null, region: null }
  }
}

export function writeSaved(saved: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved))
  } catch {
    // Storage is blocked or full: the site works, it just won't remember.
  }
}
