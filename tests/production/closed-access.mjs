// Run against `npm run build` + `npm run preview -- --port 5174` with no Supabase env.
import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
    : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(
    (process.env.PREVIEW_URL || "http://127.0.0.1:5174") + "/dashboard",
  );
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toContainText(
    "Production access is not configured",
  );
  await expect(
    page.getByRole("button", { name: /Continue with Google/ }),
  ).toBeDisabled();
  for (const role of [
    "Finance coordinator",
    "Committee member",
    "Administrator",
  ]) {
    await expect(
      page.getByRole("button", { name: new RegExp(role) }),
    ).toHaveCount(0);
  }
  await page.evaluate(() =>
    localStorage.setItem(
      "etcf-finance-demo-session",
      "11111111-1111-4111-8111-111111111111",
    ),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Continue with Google/ }),
  ).toBeDisabled();
  expect(
    await page.evaluate(async () =>
      (await indexedDB.databases()).map((db) => db.name),
    ),
  ).not.toContain("etcf-finance-demo-v1");
  expect(errors).toEqual([]);
  await page.screenshot({ path: "artifacts/production-closed-access.png" });
  console.log(
    "PASS: production sign-in fails closed, has no demo role selector and ignores a forged local demo session.",
  );
} finally {
  await browser.close();
}
