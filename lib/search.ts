import { countries, type Country } from "@/lib/holidays"

/** Everyday names that differ from the ones in the list. */
const ALSO_KNOWN_AS: Record<string, string> = {
  CD: "democratic republic of the congo",
  CI: "cote d'ivoire",
  CV: "cabo verde",
  CZ: "czech republic",
  GB: "uk great britain england scotland wales northern ireland",
  MK: "macedonia",
  NL: "holland",
  SZ: "swaziland",
  TR: "turkey",
  US: "usa america",
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()

/** Names that start with the search come first, then the rest, both A to Z. */
export function searchCountries(query: string): Country[] {
  const q = plain(query)
  if (!q) return countries
  const rank = ({ code, name }: Country) => {
    const n = plain(name)
    if (n.startsWith(q) || code.toLowerCase() === q) return 0
    if (n.includes(q) || (ALSO_KNOWN_AS[code] ?? "").includes(q)) return 1
    return 2
  }
  return countries
    .map((country) => ({ country, rank: rank(country) }))
    .filter((r) => r.rank < 2)
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.country)
}
