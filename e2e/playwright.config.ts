import { defineConfig, devices } from "@playwright/test";

// Expects the full stack on BASE_URL (default http://localhost:3000), with the API
// started with DEMO_MODE=true and LLM_PROVIDER=fake. See .github/workflows/ci.yml.
export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
});
