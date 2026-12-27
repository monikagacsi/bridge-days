import { defineConfig, devices } from "@playwright/test"

const PORT = 3218

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 5,
  timeout: 60_000,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, timezoneId: "Europe/Budapest" },
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
  },
  projects: [
    { name: "chrome", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "safari", use: devices["Desktop Safari"] },
  ],
})
