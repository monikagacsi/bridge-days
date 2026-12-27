"use client"

import { CaretDownIcon } from "@phosphor-icons/react"
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { Flag } from "@/components/bridge-days/flag"
import { getCountry, warningFor } from "@/lib/holidays"
import { searchCountries } from "@/lib/search"

type Props = {
  value: string | null
  year: number
  onPick: (code: string) => void
  /** Keeps keyboard users in place when the picker moves to the top bar. */
  focusOnMount?: boolean
}

export function CountryPicker({ value, year, onPick, focusOnMount }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const results = open ? searchCountries(query) : []

  useEffect(() => {
    if (focusOnMount) button.current?.focus({ preventScroll: true })
  }, [focusOnMount])

  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [open])

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" })
  }, [active, open])

  function show() {
    setQuery("")
    setActive(
      Math.max(
        0,
        searchCountries("").findIndex((c) => c.code === value)
      )
    )
    setOpen(true)
  }

  function choose(code?: string) {
    if (!code) return
    setOpen(false)
    button.current?.focus({ preventScroll: true })
    onPick(code)
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = results.length - 1
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      PageDown: Math.min(active + 8, last),
      PageUp: Math.max(active - 8, 0),
    }
    if (event.key in moves) {
      event.preventDefault()
      setActive(Math.max(0, moves[event.key]))
    } else if (event.key === "Enter") {
      event.preventDefault()
      choose(results[active]?.code)
    } else if (event.key === "Escape") {
      setOpen(false)
      button.current?.focus({ preventScroll: true })
    }
  }

  const country = value ? getCountry(value) : null
  return (
    <div
      className="picker"
      ref={root}
      onBlur={(event) => {
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget))
          setOpen(false)
      }}
    >
      <button
        ref={button}
        type="button"
        className="control picker-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={country ? `Country: ${country.name}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
      >
        {country && <Flag code={country.code} />}
        <span className="picker-name">
          {country?.name ?? "choose a country"}
        </span>
        <CaretDownIcon weight="bold" aria-hidden />
      </button>
      {open && (
        <div className="picker-menu">
          <input
            autoFocus
            role="combobox"
            aria-label="Search countries"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls={`${id}-list`}
            aria-activedescendant={
              results[active] ? `${id}-${results[active].code}` : undefined
            }
            placeholder="Search countries"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
          />
          <ul
            id={`${id}-list`}
            ref={list}
            role="listbox"
            aria-label="Countries"
          >
            {results.map((c, i) => (
              <li
                key={c.code}
                id={`${id}-${c.code}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(c.code)}
              >
                <Flag code={c.code} />
                <span>{c.name}</span>
                {warningFor(c.code, year) && <small>Not confirmed</small>}
              </li>
            ))}
          </ul>
          <p className="picker-empty" role="status">
            {results.length === 0 && "No country matches that search."}
          </p>
        </div>
      )}
    </div>
  )
}
