import { test, expect } from "@playwright/test";
test("month selection and year-end reporting stay simple and correct", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Finance coordinator/ }).click();
  await page.locator(".metrics-grid").waitFor();
  await page
    .getByLabel("Dashboard month", { exact: true })
    .selectOption("2026-10");
  await expect(
    page.getByRole("heading", { name: "October 2026 Tamil Mass", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".metric").first().locator("strong")).toHaveText(
    "$485.00",
  );
  await page.goto("/reports");
  await expect(
    page.getByLabel("Report type", { exact: true }),
  ).not.toBeVisible();
  await page
    .getByLabel("Report month", { exact: true })
    .selectOption("2026-10");
  await expect(
    page.locator(".report-totals>div").first().locator("strong"),
  ).toHaveText("$485.00");
  await page.getByRole("link", { name: "Export Year", exact: true }).click();
  await page
    .getByLabel("Financial year starting", { exact: true })
    .selectOption("2026");
  const section = page
    .locator(".report-document section")
    .filter({
      has: page.getByRole("heading", {
        name: "Monthly breakdown",
        exact: true,
      }),
    });
  await expect(section.locator("tbody tr")).toHaveCount(12);
  const promise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Excel", exact: true }).click();
  expect((await promise).suggestedFilename()).toContain(".xlsx");
});
test("Admin updates two suggested rates with one effective date while existing Masses keep theirs", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Administrator/ }).click();
  await page.locator(".metrics-grid").waitFor();
  await page.goto("/masses");
  const oldPath = await page
    .locator(".monthly-mass-card")
    .first()
    .getAttribute("href");
  await page.goto("/settings");
  await page.getByRole("link", { name: /^Rates / }).click();
  await page
    .getByLabel("Mass Offering per person (CAD)", { exact: true })
    .fill("17");
  await page.getByLabel("Mass Intention (CAD)", { exact: true }).fill("20");
  await page.getByLabel("Effective from", { exact: true }).fill("2026-12-01");
  await page.getByRole("button", { name: "Save rates", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Rates saved." }),
  ).toBeVisible();
  await page.goto("/masses/new");
  await page
    .getByLabel("Mass name", { exact: true })
    .fill("December rate check");
  await page.getByLabel("Date", { exact: true }).fill("2026-12-13");
  await page
    .getByRole("button", { name: "Add Monthly Mass", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add Walk-In Family", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Name", { exact: true })
    .fill("New rate family");
  await page
    .getByRole("button", { name: "Add family & record payment", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Use $34.00", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close panel", exact: true }).click();
  await page.goto(oldPath!);
  await page.locator(".family-main").first().click();
  await expect(page.locator(".quick-suggestion").first()).toContainText(
    "$15.00 per person",
  );
});
