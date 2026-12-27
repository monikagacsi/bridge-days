import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import { countryButton, expect, open, pick, test } from "./helpers"

test.use({ contextOptions: { reducedMotion: "reduce" } })

async function check(page: Page, state: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze()
  expect(
    violations.map((v) => `${v.id}: ${v.nodes[0].html}`),
    state
  ).toEqual([])
}

for (const width of [375, 1280])
  test(`passes automated checks at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    await check(page, "opening")
    await countryButton(page).click()
    await check(page, "country list")
    await page.keyboard.press("Escape")
    await pick(page, "Belarus")
    await check(page, "confirmed country")
    await page
      .getByRole("button", { name: "Select all suggested days" })
      .click()
    await check(page, "days selected")
    await pick(page, "Algeria")
    await check(page, "country with a warning")
    await page.getByRole("button", { name: "Whole year" }).click()
    await check(page, "whole year")
  })

test("the whole site works from the keyboard", async ({
  page,
  browserName,
}) => {
  // Safari only tabs to buttons with a system setting or Option held down.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"
  await open(page)
  await page.keyboard.press(tab)
  await expect(countryButton(page)).toBeFocused()
  await page.keyboard.press("Enter")
  await page.keyboard.type("germany")
  await page.keyboard.press("Enter")
  await expect(countryButton(page)).toBeFocused()
  await page.keyboard.press(tab)
  await expect(page.getByLabel("Region")).toBeFocused()
  await page.keyboard.press(tab)
  await expect(page.getByLabel("Year")).toBeFocused()
  await page.keyboard.press(tab)
  await page.keyboard.press(tab)
  await expect(page.getByLabel("PTO days to use")).toBeFocused()
  await page.keyboard.press("ArrowUp")
  await expect(page.getByLabel("PTO days to use")).toHaveValue("21")
  for (let i = 0; i < 4; i++) await page.keyboard.press(tab)
  await expect(
    page.getByRole("button", { name: "Select all suggested days" })
  ).toBeFocused()
  await page.keyboard.press(tab)
  await page.keyboard.press("Space")
  const day = page.locator(".day:focus")
  await expect(day).toHaveAttribute("aria-pressed", "true")
  // The sticky bar must not cover the focused day
  const bar = (await page.locator(".bar").boundingBox())!
  expect((await day.boundingBox())!.y).toBeGreaterThanOrEqual(
    bar.y + bar.height
  )
})
