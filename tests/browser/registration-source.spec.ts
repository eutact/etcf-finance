import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import Papa from "papaparse";

// Optional, read-only source snapshot supplied outside the project. Never commit real registrations.
test.use({ trace: "off", screenshot: "off", video: "off" });
test("isolated registration snapshot imports, payments and duplicate review", async ({
  page,
}) => {
  test.skip(
    !process.env.ETCF_REGISTRATION_TEST_FILE,
    "Provide a temporary registration matrix to run this integration check.",
  );
  const matrix: string[][] = JSON.parse(
    await readFile(process.env.ETCF_REGISTRATION_TEST_FILE!, "utf8"),
  );
  const csv = Papa.unparse(matrix);
  await page.goto("/login");
  await page.getByRole("button", { name: /Finance coordinator/ }).click();
  await page.locator(".metrics-grid").waitFor();
  await page.goto("/masses/new");
  await page
    .getByLabel("Mass name", { exact: true })
    .fill("December source acceptance test");
  await page.getByLabel("Date", { exact: true }).fill("2026-12-26");
  await page
    .getByRole("button", { name: "Add Monthly Mass", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "December source acceptance test",
      exact: true,
    }),
  ).toBeVisible();
  const path = new URL(page.url()).pathname;
  await page.getByRole("link", { name: "Import Sheet", exact: true }).click();
  const upload = async () =>
    page
      .getByLabel("Registration file", { exact: true })
      .setInputFiles({
        name: "temporary-test-registrations.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(csv),
      });
  await upload();
  await expect(
    page.getByRole("heading", {
      name: "Check the column matches",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Preview registrations", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: `${matrix.length - 1} registrations found`,
      exact: true,
    }),
  ).toBeVisible();
  const choices = page.locator(
      ".import-preview-row input[type=checkbox]:checked",
    ),
    imported = await choices.count();
  expect(imported).toBeGreaterThan(0);
  await page
    .getByRole("button", { name: `Import ${imported} Families`, exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: `${imported} families imported`,
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Open family list", exact: true })
    .click();
  await expect(page.locator(".simple-family-row")).toHaveCount(imported);
  await page.locator(".family-main").first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Amount (CAD)", { exact: true }).fill("25+5");
  await dialog.getByRole("button", { name: "e-Transfer", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Save Payment", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole("link", { name: "Report", exact: true }).click();
  await expect(
    page.locator(".report-totals>div").first().locator("strong"),
  ).toHaveText("$30.00");
  await page.goto(path + "/import");
  await upload();
  await expect(
    page.getByText("Your saved column matches were applied.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".import-preview-row input[type=checkbox]:checked"),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Import 0 Families", exact: true }),
  ).toBeDisabled();
  // Playwright discards the isolated browser context and its IndexedDB after the test.
  console.log(
    JSON.stringify({
      sourceRows: matrix.length - 1,
      imported,
      excluded: matrix.length - 1 - imported,
      paymentCents: 3000,
      duplicateRetryReady: 0,
    }),
  );
});
