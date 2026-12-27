import {
  counter,
  countryButton,
  expect,
  open,
  pick,
  test,
  warnings,
} from "./helpers"

test.describe("opening", () => {
  test("shows only the question, with nothing to scroll to", async ({
    page,
  }) => {
    await open(page)
    await expect(page.getByText("I work in")).toBeVisible()
    await expect(
      page.getByText("Find the best days to take off around public holidays.")
    ).toBeVisible()
    await expect(page.locator(".month")).toHaveCount(0)
    const extra = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight
    )
    expect(extra).toBeLessThanOrEqual(0)
  })

  test("guesses the country from the time zone and waits for a yes", async ({
    page,
  }) => {
    await open(page)
    await expect(page.locator(".month")).toHaveCount(0)
    await page
      .getByRole("button", { name: /Looks like Hungary\? Yes, use it/ })
      .click()
    await expect(countryButton(page)).toHaveAccessibleName("Country: Hungary")
    await expect(countryButton(page)).toBeFocused()
    await expect(page.locator(".month")).toHaveCount(12)
    await expect(page.locator(".year")).toHaveText("2027")
  })

  test.describe("somewhere we have no dates for", () => {
    test.use({ timezoneId: "Asia/Kolkata" })
    test("makes no guess", async ({ page }) => {
      await open(page)
      await expect(page.getByText("Looks like")).toHaveCount(0)
    })
  })
})

test.describe("country search", () => {
  test("finds countries by part of a name, accent or everyday name", async ({
    page,
  }) => {
    await open(page)
    await countryButton(page).click()
    const search = page.getByRole("combobox")
    for (const [text, first] of [
      ["ger", "Germany"],
      ["curacao", "Curaçao"],
      ["turkey", "Türkiye"],
      ["usa", "United States"],
      ["england", "United Kingdom"],
    ]) {
      await search.fill(text)
      await expect(page.getByRole("option").first()).toContainText(first)
    }
    await search.fill("zzz")
    await expect(
      page.getByText("No country matches that search.")
    ).toBeVisible()
    await search.press("Enter")
    await expect(page.locator(".month")).toHaveCount(0)
  })

  test("works with the keyboard alone", async ({ page }) => {
    await open(page)
    await countryButton(page).focus()
    await page.keyboard.press("Enter")
    await page.keyboard.type("united")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await expect(countryButton(page)).toHaveAccessibleName(
      "Country: United States"
    )
    await page.keyboard.press("Enter")
    await page.keyboard.press("Escape")
    await expect(
      page.getByRole("combobox", { name: "Search countries" })
    ).toHaveCount(0)
    await expect(countryButton(page)).toBeFocused()
  })

  test("closes when clicking elsewhere", async ({ page }) => {
    await open(page)
    await countryButton(page).click()
    await page.mouse.click(5, 700)
    await expect(page.getByRole("listbox")).toHaveCount(0)
  })
})

test("region appears only where holidays differ, and changes the calendar", async ({
  page,
}) => {
  await open(page)
  await pick(page, "Hungary")
  await expect(page.getByLabel("Region")).toHaveCount(0)
  await pick(page, "Germany")
  const epiphany = page.locator('[data-date="2027-01-06"]')
  await expect(epiphany).not.toHaveClass(/holiday/)
  await page.getByLabel("Region").selectOption({ label: "Bavaria" })
  await expect(epiphany).toHaveClass(/holiday/)
})

test.describe("PTO days", () => {
  test("starts at 20 and follows the buttons, arrows and typing", async ({
    page,
  }) => {
    await open(page)
    await pick(page, "Hungary")
    const field = page.getByLabel("PTO days to use")
    await expect(field).toHaveValue("20")
    await page.getByRole("button", { name: "One day more" }).click()
    await expect(field).toHaveValue("21")
    await field.press("ArrowDown")
    await field.fill("10")
    await expect(page.locator(".headline")).toHaveText(
      "10 PTO days become 27 days off, in 4 breaks."
    )
    await expect(counter(page, "suggested days")).toHaveText("10")
  })

  test("copes with an empty box, text and numbers that are too big", async ({
    page,
  }) => {
    await open(page)
    await pick(page, "Hungary")
    const field = page.getByLabel("PTO days to use")
    await field.fill("")
    await field.blur()
    await expect(field).toHaveValue("20")
    await field.fill("abc")
    await field.blur()
    await expect(field).toHaveValue("20")
    await field.fill("999")
    await expect(field).toHaveValue("40")
    await expect(
      page.getByRole("button", { name: "One day more" })
    ).toBeDisabled()
    await field.fill("0")
    await expect(page.locator(".headline")).toHaveText(
      "Add a PTO day to see your first bridge."
    )
    await expect(page.locator(".day.suggested")).toHaveCount(0)
  })
})

test.describe("selecting days", () => {
  test("adds, removes and selects all, without moving the page", async ({
    page,
  }) => {
    await open(page)
    await pick(page, "Hungary")
    const day = page.locator('[data-date="2027-06-09"]')
    await day.scrollIntoViewIfNeeded()
    await expect(day).toHaveAccessibleName("9 June")
    const before = await day.boundingBox()
    await day.click()
    await expect(day).toHaveAttribute("aria-pressed", "true")
    expect((await day.boundingBox())!.y).toBeCloseTo(before!.y, 0)
    await expect(counter(page, "day you selected")).toHaveText("1")

    await page
      .getByRole("button", { name: "Select all suggested days" })
      .click()
    await expect(counter(page, "days you selected")).toHaveText("21")
    await page.getByRole("button", { name: "Clear selected days" }).click()
    await expect(counter(page, "days you selected")).toHaveText("0")
  })

  test("keeps the selection when PTO changes and clears it for a new country", async ({
    page,
  }) => {
    await open(page)
    await pick(page, "Hungary")
    await page.locator('[data-date="2027-06-09"]').click()
    await page.getByLabel("PTO days to use").fill("5")
    await expect(counter(page, "day you selected")).toHaveText("1")
    await pick(page, "Austria")
    await expect(counter(page, "days you selected")).toHaveText("0")
  })

  test("weekends and holidays can't be selected", async ({ page }) => {
    await open(page)
    await pick(page, "Hungary")
    await expect(
      page.locator("button.day.weekend, button.day.holiday")
    ).toHaveCount(0)
  })
})

test("counters match the days on the calendar", async ({ page }) => {
  await open(page)
  for (const name of ["Hungary", "Belarus", "Algeria", "San Marino"]) {
    await pick(page, name)
    const shown = await page.evaluate(() => {
      const count = (s: string) => document.querySelectorAll(s).length
      const value = (label: string) =>
        Number(
          document.querySelector(`[data-counter="${label}"] dd`)!.textContent
        )
      return {
        days: count(".day"),
        off: count("div.day"),
        suggested: count(".day.suggested") - value("suggested days"),
        weekdays: value("holidays on weekdays"),
        weekend: value("weekend days"),
      }
    })
    expect(shown.days).toBe(365)
    expect(shown.suggested).toBe(0)
    // Belarus also has one moved rest day, which is not a holiday of its own.
    const moved = name === "Belarus" ? 1 : 0
    expect(shown.off, name).toBe(shown.weekend + shown.weekdays + moved)
  }
})

test("working weekend is explained only where there is one", async ({
  page,
}) => {
  await open(page)
  await pick(page, "Hungary")
  await expect(page.getByText("Working weekend").first()).toHaveCount(0)
  await pick(page, "Belarus")
  await expect(page.getByText("Working weekend").first()).toBeVisible()
  await expect(
    page.getByRole("button", { name: /8 May.*Working day/ })
  ).toBeVisible()
})

test("whole-year view shows all twelve months", async ({ page }) => {
  await open(page)
  await pick(page, "Hungary")
  await page.getByRole("button", { name: "Whole year" }).click()
  await expect(page.locator(".overview .month")).toHaveCount(12)
  await page.locator('[data-date="2027-06-09"]').click()
  await page.getByRole("button", { name: "Months", exact: true }).click()
  await expect(page.locator('[data-date="2027-06-09"]')).toHaveClass(/selected/)
})

test.describe("warnings", () => {
  test("follow the country and the year", async ({ page }) => {
    await open(page)
    await pick(page, "Hungary")
    await expect(warnings(page)).toHaveCount(0)
    await page.getByLabel("Year").selectOption("2028")
    await expect(page.locator(".year")).toHaveText("2028")
    await expect(
      page.getByRole("status").filter({ hasText: "Hungary’s 2028 dates" })
    ).toBeVisible()
    await page.getByLabel("Year").selectOption("2027")
    await expect(warnings(page)).toHaveCount(0)
    await pick(page, "Algeria")
    await expect(warnings(page)).toHaveCount(2)
    await expect(warnings(page).first()).toContainText("such as Eid")
  })

  test("are announced in the list before choosing", async ({ page }) => {
    await open(page)
    await countryButton(page).click()
    await page.getByRole("combobox").fill("a")
    await expect(page.getByRole("option", { name: "Algeria" })).toContainText(
      "Not confirmed"
    )
    await expect(
      page.getByRole("option", { name: "Austria" })
    ).not.toContainText("Not confirmed")
  })
})

test.describe("coming back", () => {
  test("remembers the country and region", async ({ page }) => {
    await open(page)
    await pick(page, "Germany")
    await page.getByLabel("Region").selectOption({ label: "Bavaria" })
    await page.reload()
    await expect(countryButton(page)).toHaveAccessibleName("Country: Germany")
    await expect(page.getByLabel("Region")).toHaveValue("BY")
  })

  for (const [what, value] of [
    ["a country that no longer exists", '{"country":"XX"}'],
    ["broken data", "{not json"],
    ["the wrong kind of data", "null"],
  ])
    test(`starts over with ${what}`, async ({ page }) => {
      await page.addInitScript(
        (v) => localStorage.setItem("bridgeDays", v),
        value
      )
      await open(page)
      await expect(page.getByText("I work in")).toBeVisible()
    })

  test("works when storage is blocked", async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Blocked", "SecurityError")
        },
      })
    )
    await open(page)
    await pick(page, "Hungary")
    await expect(page.locator(".month")).toHaveCount(12)
  })
})

test.describe("over the year", () => {
  test("switches to 2028 on 1 November 2027", async ({ page }) => {
    await open(page, "2027-10-31T12:00:00")
    await pick(page, "Hungary")
    await expect(page.locator(".year")).toHaveText("2027")
    await page.clock.setFixedTime(new Date("2027-11-01T12:00:00"))
    await page.reload()
    await expect(page.locator(".year")).toHaveText("2028")
  })

  test("never suggests days that have passed", async ({ page }) => {
    await open(page, "2027-08-22T12:00:00")
    await pick(page, "Hungary")
    const dates = await page
      .locator(".day.suggested")
      .evaluateAll((days) => days.map((d) => (d as HTMLElement).dataset.date!))
    expect(dates.length).toBeGreaterThan(0)
    expect(dates.every((d) => d >= "2027-08-22")).toBe(true)
  })

  test("says so when the year isn't available yet", async ({ page }) => {
    await open(page, "2029-03-01T12:00:00")
    await pick(page, "Hungary")
    await expect(
      page.getByText("We don’t have 2029 yet, so this is 2028.")
    ).toBeVisible()
    await expect(page.locator(".headline")).toHaveText(
      "There are no bridge days left in 2028."
    )
  })
})
