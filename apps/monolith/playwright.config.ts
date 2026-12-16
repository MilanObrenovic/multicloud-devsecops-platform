import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// Locally: the database from compose.yaml. In CI: a PostgreSQL service container.
process.env.DATABASE_URL ??= "postgres://quill:quill-local-dev-only@localhost:5432/quill";

export default defineConfig({
  testDir: "./e2e",
  // Tests share one database and reset it between tests, so they run one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  // Migrate, then test the standalone production server, the same one the image runs.
  webServer: {
    command: "bun run db:migrate && bun run build && bun run start",
    url: `${baseURL}/api/health/ready`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { DATABASE_URL: process.env.DATABASE_URL, PORT: String(PORT), HOSTNAME: "127.0.0.1" },
  },
});
