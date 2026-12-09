import { expect, test, type Page } from "@playwright/test";

// Skip the first-visit welcome dialog (it has its own test below) and collect console errors.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("focusflow.onboarded", "1"));
});

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

async function mashSpaceUntilSaved(page: Page) {
  for (let i = 0; i < 60 && !(await page.getByText("Saved", { exact: true }).count()); i++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(400);
  }
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 30_000 });
}

test("welcome dialog shows once and can be dismissed with the keyboard", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await ctx.close();
});

test("demo data fills the dashboard, report and variability table; delete clears it", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Load demo data" }).click();
  await page.getByRole("link", { name: /Open results/ }).click();
  await expect(page.locator(".recharts-radar")).toBeVisible();
  await expect(page.getByText("How steady are your scores?")).toBeVisible();
  await expect(page.getByText(/Pattern in your data/)).toBeVisible(); // sleep → focus insight
  await page.getByRole("link", { name: /Create report/ }).click();
  await expect(page.getByText(/Demo records are excluded/)).toBeVisible();
  await page.goto("/#/results");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete all" }).click();
  await expect(page.getByText("No results yet")).toBeVisible();
  expect(errors).toEqual([]);
});

test("screening wizard scores a full questionnaire from the keyboard", async ({ page }) => {
  await page.goto("/#/screening");
  for (let q = 1; q <= 18; q++) {
    await expect(page.getByText(`Question ${q} of 18`)).toBeVisible();
    await page.keyboard.press("4");
    await page.waitForTimeout(320);
  }
  await page.getByRole("button", { name: "See my result" }).click();
  await expect(page.getByText("Positive screen").first()).toBeVisible();
});

test("practice round gives feedback and is not saved; the real run is", async ({ page }) => {
  await page.goto("/#/trials/gonogo?quick=1");
  await page.getByRole("button", { name: /Practice first/ }).click();
  await expect(page.getByText("Practice complete")).toBeVisible({ timeout: 40_000 });
  expect(await page.evaluate(() => localStorage.getItem("focusflow.records.v1"))).toBeNull();
  await page.getByRole("button", { name: "Start the real test" }).click();
  await mashSpaceUntilSaved(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("focusflow.records.v1")!).length)).toBe(1);
});

test("leaving the page during a run discards it", async ({ page }) => {
  await page.goto("/#/trials/cpt?quick=1");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator(".stage")).toBeVisible();
  await page.waitForSelector(".stage .letter, .stage .fixation", { timeout: 8000 });
  await page.evaluate(() => window.dispatchEvent(new Event("blur"))); // user switched windows
  await expect(page.getByText("This run was discarded")).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => localStorage.getItem("focusflow.records.v1"))).toBeNull();
});

test("stroop and digit span runs are saved", async ({ page }) => {
  await page.goto("/#/trials/stroop?quick=1");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let i = 0; i < 6; i++) { await page.waitForSelector(".word"); await page.keyboard.press("r"); await page.waitForTimeout(450); }
  await expect(page.getByText("Interference")).toBeVisible({ timeout: 15_000 });

  await page.goto("/#/trials/span");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let i = 0; i < 4; i++) { await page.getByRole("button", { name: "OK" }).click({ timeout: 25_000 }); }
  await expect(page.getByText("Forward span", { exact: true })).toBeVisible({ timeout: 15_000 });
});

test("daily check builds a streak", async ({ page }) => {
  await page.goto("/#/daily?quick=1");
  await page.getByRole("button", { name: "Skip check-in" }).click();
  for (const task of ["gonogo", "stroop", "cpt"]) {
    await page.getByRole("button", { name: "Start", exact: true }).click();
    if (task === "stroop") for (let i = 0; i < 4; i++) { await page.waitForSelector(".word"); await page.keyboard.press("g"); await page.waitForTimeout(450); }
    else await page.waitForTimeout(task === "cpt" ? 9500 : 7500);
  }
  await expect(page.getByText("All done")).toBeVisible({ timeout: 20_000 });
  await page.goto("/");
  await expect(page.getByText("🔥 1-day streak")).toBeVisible();
});

test("theme toggle switches and persists", async ({ page }) => {
  await page.goto("/");
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole("button", { name: /Switch to/ }).click();
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  expect(after).not.toBe(before);
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
});

test("skip link moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("main");
});

test.describe("mobile layout (390px)", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true });
  for (const route of ["/", "#/screening", "#/trials", "#/results", "#/wellbeing", "#/daily"]) {
    test(`no horizontal overflow on ${route}`, async ({ page }) => {
      await page.goto("/" + route.replace(/^\//, ""));
      await page.waitForTimeout(500);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }
});

test("PWA: manifest and icons are served, and the app loads offline after first visit", async ({ page, context }) => {
  const res = await page.request.get("/manifest.webmanifest");
  expect(res.ok()).toBeTruthy();
  const manifest = await res.json();
  for (const icon of manifest.icons) expect((await page.request.get("/" + icon.src)).ok()).toBeTruthy();

  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // let the worker take control and cache the hashed assets
  await page.waitForTimeout(1000);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: /Understand your attention/ })).toBeVisible();
  await context.setOffline(false);
});
