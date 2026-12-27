import data from "../../data/holidays.json" with { type: "json" }
import { expect, open, pick, test } from "./helpers"

const everyCountry = Object.values(data.countries).map((c) => c.name)
/** Long names, regions, warnings and working weekends: used where all 204 would be slow. */
const hardest = [
  "Bosnia and Herzegovina",
  "Germany",
  "Belarus",
  "Montenegro",
  "Türkiye",
  "United Kingdom",
]

/** Lists anything cut off, overlapping, uneven or wider than the screen. */
function findProblems() {
  const problems: string[] = []
  const root = document.documentElement
  if (root.scrollWidth > innerWidth)
    problems.push(`page is ${root.scrollWidth}px wide`)
  const text =
    ".title h1, .title p, .picker-name, .legend li, .view button, .warning span, .headline, .select-all, " +
    ".month h2, .break, .holiday-list li, .weekday, .day-label, .counters dt, .counters dd, .credit, .ending h2"
  for (const el of document.querySelectorAll<HTMLElement>(text)) {
    const box = el.getBoundingClientRect()
    if (!box.width) continue
    if (
      el.scrollWidth > Math.ceil(box.width) + 1 ||
      box.right > innerWidth + 1 ||
      box.left < -1
    )
      problems.push(
        `cut off: ${el.className || el.tagName} "${el.textContent}"`
      )
    const day = el.closest(".day")?.getBoundingClientRect()
    if (day && box.bottom > day.bottom + 1)
      problems.push(`spills out: "${el.textContent}"`)
  }
  for (const grid of document.querySelectorAll(".grid")) {
    const widths = [...grid.querySelectorAll(".weekday")].map(
      (d) => d.getBoundingClientRect().width
    )
    if (Math.max(...widths) - Math.min(...widths) > 1)
      problems.push("uneven columns")
  }
  const title = document.querySelector(".title")!.getBoundingClientRect()
  for (const name of [".year", ".opening"]) {
    const other = document.querySelector(name)?.getBoundingClientRect()
    if (other && other.top < title.bottom && other.left < title.right)
      problems.push(`${name} overlaps the title`)
  }
  return problems
}

test.use({ contextOptions: { reducedMotion: "reduce" } })

for (const width of [320, 375, 760, 1000, 1440]) {
  test(`nothing is cut off at ${width}px`, async ({ page, browserName }) => {
    test.setTimeout(150_000)
    await page.setViewportSize({ width, height: width < 700 ? 700 : 850 })
    await open(page)
    expect(await page.evaluate(findProblems)).toEqual([])
    const countries = browserName === "chromium" ? everyCountry : hardest
    for (const name of countries) {
      await pick(page, name)
      expect(await page.evaluate(findProblems), name).toEqual([])
    }
    await page.getByRole("button", { name: "Whole year" }).click()
    expect(await page.evaluate(findProblems), "whole year").toEqual([])
  })
}

test("labels come back when the window gets wider", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await open(page)
  await pick(page, "Hungary")
  await expect(page.locator(".month").first()).toHaveAttribute(
    "data-listed",
    ""
  )
  await page.setViewportSize({ width: 1440, height: 850 })
  await expect(page.locator(".month").first()).not.toHaveAttribute(
    "data-listed",
    ""
  )
})

for (const [width, height] of [
  [320, 568],
  [812, 375],
  [1280, 600],
])
  test(`the year clears the title on a short ${width}x${height} screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    for (const name of ["Hungary", "Bosnia and Herzegovina"]) {
      await pick(page, name)
      expect(await page.evaluate(findProblems), name).toEqual([])
    }
  })
