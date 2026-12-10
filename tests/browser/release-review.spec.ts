import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("release notes and contextual help work for users and administrators", async ({
  page,
}, info) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Committee member/ }).click();
  await page.locator(".metrics-grid").waitFor();
  await page.getByRole("link", { name: /ETCF Finance · v/ }).click();
  await expect(
    page.getByRole("heading", { name: "About this application", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Bug fixes", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Developer information", exact: true }),
  ).toHaveCount(0);
  await page.getByText("Help with this page", { exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Version and application information",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath("about-user.png"),
    fullPage: true,
  });
  if (info.project.name === "desktop") {
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations.map((v) => v.id)).toEqual([]);
  }
  await page.evaluate(() =>
    localStorage.removeItem("etcf-finance-demo-session"),
  );
  await page.goto("/login");
  await page.getByRole("button", { name: /Administrator/ }).click();
  await page.locator(".metrics-grid").waitFor();
  await page.goto("/about");
  await expect(
    page.getByRole("heading", { name: "Developer information", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Recent commit messages", exact: true }),
  ).toBeVisible();
  await page.goto("/settings/system");
  await page
    .getByLabel("Financial year starts in", { exact: true })
    .selectOption("4");
  await page
    .getByRole("button", { name: "Save settings", exact: true })
    .click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Organization settings saved." }),
  ).toBeVisible();
  await page.goto("/reports/year-end");
  const year = page.getByLabel("Financial year starting", { exact: true });
  await year.selectOption("2024");
  await expect(page.locator(".report-document")).toContainText("2024-04-01");
  await expect(page.locator(".report-document")).toContainText("2025-03-31");
  await page.getByLabel("Year basis", { exact: true }).selectOption("calendar");
  await page.getByLabel("Calendar year", { exact: true }).selectOption("2024");
  await expect(page.locator(".report-document")).toContainText("2024-01-01");
  await expect(page.locator(".report-document")).toContainText("2024-12-31");
  for (const name of ["Download PDF", "Export Excel", "Export CSV"]) {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name, exact: true }).click();
    expect((await pending).suggestedFilename()).toContain(
      "2024-01-01-to-2024-12-31",
    );
  }
  await page.goto("/expenses/new");
  await page.getByText("Help with this page", { exact: true }).click();
  await expect(page.locator(".route-help-content")).toContainText(
    "Save Expense once",
  );
  await page
    .getByLabel("Vendor / Paid To", { exact: true })
    .fill("Draft retained during help");
  await page.getByText("Help for Amount (CAD)", { exact: true }).click();
  await expect(
    page.getByLabel("Vendor / Paid To", { exact: true }),
  ).toHaveValue("Draft retained during help");
  await expect(
    page.getByLabel("Take receipt photo", { exact: true }),
  ).toHaveAttribute("capture", "environment");
});
