import { defineConfig } from "@playwright/test";

// Runs against a running app: local (pnpm --filter web dev with the API and local Supabase)
// or the hosted URL through E2E_BASE_URL. Uses the installed Chrome, so no browser download.
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    channel: "chrome",
    trace: "retain-on-failure",
  },
});
