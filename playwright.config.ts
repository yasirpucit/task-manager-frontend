import { defineConfig, devices } from "@playwright/test";

const BASE_URL = "http://localhost:4173";

// No `isMobile`: it lets the layout viewport grow to fit wide content, which
// would hide the horizontal overflow the smoke test looks for.
const viewport = (width: number, height: number) => ({
  ...devices["Desktop Chrome"],
  viewport: { width, height },
});

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./e2e-results/artifacts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["json", { outputFile: "e2e-results/results.json" }],
  ],
  use: { baseURL: BASE_URL, colorScheme: "light" },
  projects: [
    { name: "phone", use: viewport(375, 812) },
    { name: "tablet", use: viewport(768, 1024) },
    { name: "desktop", use: viewport(1280, 800) },
  ],
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // Never a real backend: every request to this host is answered by e2e/mock-api.ts.
    env: { VITE_API_URL: "http://api.e2e.test" },
  },
});
