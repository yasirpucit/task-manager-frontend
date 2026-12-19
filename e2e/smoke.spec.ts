import { expect, test, type Page } from "@playwright/test";

import { mockApi, signIn } from "./mock-api";

interface SmokePage {
  name: string;
  path: string;
  signedIn: boolean;
  // Text that only shows once the page's data has loaded.
  ready?: string;
}

// Add new pages here.
const PAGES: SmokePage[] = [
  { name: "landing", path: "/", signedIn: false },
  { name: "login", path: "/login", signedIn: false },
  { name: "dashboard", path: "/dashboard", signedIn: true, ready: "Completion Rate" },
  { name: "tasks", path: "/tasks", signedIn: true, ready: "Prepare quarterly roadmap review" },
  { name: "users", path: "/users", signedIn: true, ready: "liam.chen@example.com" },
  { name: "settings", path: "/settings", signedIn: true, ready: "Account details" },
  { name: "not-found", path: "/no-such-page", signedIn: false },
];

const open = async (page: Page, { path, signedIn }: SmokePage) => {
  if (!signedIn) {
    await page.goto(path);
    return;
  }
  // Loading a protected URL directly ends up on /dashboard, because
  // ProtectedRoute redirects before the profile has loaded. So load the app
  // first, then change route inside it.
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await page.evaluate((to) => {
    window.history.pushState({}, "", to);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
};

for (const smokePage of PAGES) {
  test(smokePage.name, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`console: ${message.text()}`);
    });
    page.on("pageerror", (error) => errors.push(`uncaught: ${error.message}`));

    // Keeps the time-of-day greeting the same in every screenshot.
    await page.clock.setFixedTime(new Date("2026-06-15T10:00:00"));
    const unmocked = await mockApi(page);
    if (smokePage.signedIn) await signIn(page);

    await open(page, smokePage);
    await page.waitForLoadState("networkidle");

    // Soft assertions: report every problem and still take the screenshot.
    await expect
      .soft(page.getByRole("heading", { level: 1 }).first(), "page is blank: no main heading")
      .toBeVisible();
    if (smokePage.ready) {
      await expect
        .soft(page.getByText(smokePage.ready).first(), "page data did not load")
        .toBeVisible();
    }
    expect.soft(new URL(page.url()).pathname, "ended up on another route").toBe(smokePage.path);

    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    if (scrollWidth > innerWidth + 1) {
      testInfo.annotations.push({ type: "overflow", description: String(scrollWidth) });
    }

    await page.screenshot({
      path: `e2e-results/screenshots/${smokePage.name}-${testInfo.project.name}.png`,
      fullPage: true,
      animations: "disabled",
    });

    expect
      .soft(
        scrollWidth,
        `horizontal overflow on "${smokePage.name}" at ${testInfo.project.name}: ` +
          `page is ${scrollWidth}px wide, window is ${innerWidth}px`,
      )
      .toBeLessThanOrEqual(innerWidth + 1);
    expect.soft(errors, "console or page errors").toEqual([]);
    expect.soft(unmocked, "API calls with no mock").toEqual([]);
  });
}
