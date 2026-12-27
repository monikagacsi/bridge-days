import { test as base, expect, type Page } from "@playwright/test"

/** Every test fails if the page logs an error, whatever else it checks. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on("pageerror", (error) => errors.push(error.message))
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text())
      })
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

export const countryButton = (page: Page) =>
  page.getByRole("button", { name: /^(Country: |choose a country)/ })

export async function pick(page: Page, name: string) {
  await countryButton(page).click()
  await page.getByRole("combobox", { name: "Search countries" }).fill(name)
  await page.getByRole("option", { name }).first().click()
  await expect(countryButton(page)).toHaveAccessibleName(`Country: ${name}`)
}

/** Opens the site on a fixed day, so the tests don't change with the calendar. */
export async function open(page: Page, today = "2026-12-27T12:00:00") {
  await page.clock.setFixedTime(new Date(today))
  await page.goto("/")
  await expect(countryButton(page)).toBeVisible()
}

export const warnings = (page: Page) => page.locator(".warning")
export const counter = (page: Page, label: string) =>
  page.locator(`[data-counter="${label}"] dd`)
