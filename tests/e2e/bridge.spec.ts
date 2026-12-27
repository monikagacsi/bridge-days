import { countryButton, expect, pick, test } from "./helpers"

const toBottom = () => window.scrollTo(0, document.documentElement.scrollHeight)

test("is grey, then painted, falls apart, and clicks shut for the train", async ({
  page,
}) => {
  await page.goto("/")
  const bridge = page.locator("canvas.bridge")
  await expect(bridge).toHaveAttribute("data-phase", "grey")
  await pick(page, "Hungary")
  await expect(bridge).toHaveAttribute("data-phase", "whole")
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight / 2)
  )
  await expect(bridge).toHaveAttribute("data-phase", "moving")
  await expect(bridge).toHaveAttribute("data-train", "")
  await page.evaluate(toBottom)
  await expect(bridge).toHaveAttribute("data-phase", "closed")
  await expect(bridge).toHaveAttribute("data-train", "running")
  await expect(bridge).toHaveAttribute("data-visitor", "nessie", {
    timeout: 15_000,
  })
  await expect(bridge).toHaveAttribute("data-train", "gone", {
    timeout: 25_000,
  })
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(bridge).toHaveAttribute("data-visitor", "")
  await expect(bridge).toHaveAttribute("data-phase", "whole")
})

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } })
  test("stays still and whole, with no train or visitors", async ({ page }) => {
    await page.goto("/")
    await pick(page, "Hungary")
    const bridge = page.locator("canvas.bridge")
    const picture = () =>
      bridge.evaluate((c: HTMLCanvasElement) => c.toDataURL())
    await expect(bridge).toHaveAttribute("data-phase", "whole")
    await expect(countryButton(page)).toBeVisible()
    await page.waitForTimeout(300)
    const before = await picture()
    await page.evaluate(toBottom)
    await page.waitForTimeout(9000)
    await expect(bridge).toHaveAttribute("data-phase", "whole")
    await expect(bridge).toHaveAttribute("data-train", "")
    await expect(bridge).toHaveAttribute("data-visitor", "")
    expect((await picture()) === before).toBe(true)
  })
})
