import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs/promises";
export async function login(page: Page, role = "Finance coordinator") {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(role) }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.locator(".metrics-grid").waitFor();
}
async function signOut(page: Page) {
  if ((page.viewportSize()?.width || 1440) < 1100)
    await page
      .getByRole("button", { name: "Open navigation", exact: true })
      .click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
}
async function create(page: Page, name: string, date = "2026-11-21") {
  await page.goto("/masses/new");
  await page.getByLabel("Mass name", { exact: true }).fill(name);
  await page.getByLabel("Date", { exact: true }).fill(date);
  await page
    .getByRole("button", { name: "Add Monthly Mass", exact: true })
    .click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  return new URL(page.url()).pathname;
}
const searchName = "Search family, email or phone";
test("simple monthly workflow: import → family payment → expense with proof → report", async ({
  page,
}, info) => {
  await login(page);
  await expect(page.locator(".desktop-sidebar nav a")).toHaveCount(5);
  const massPath = await create(page, "November 2026 — Simple acceptance");
  await page.getByRole("link", { name: "Import Sheet", exact: true }).click();
  await page
    .getByRole("button", { name: "Use sample registrations", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "3 registrations found" }),
  ).toBeVisible();
  await expect(page.locator(".mapping-grid")).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("import-preview.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Import 3 Families", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "3 families imported" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Open family list", exact: true })
    .click();
  const search = page.getByRole("textbox", { name: searchName, exact: true });
  await search.fill("Sample");
  await page.getByRole("button", { name: /^Sample Family/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("2 Adults · 3 Children · 5 Total"),
  ).toBeVisible();
  await dialog.getByLabel("Amount (CAD)", { exact: true }).fill("5*15");
  await expect(dialog.locator(".quick-calculated strong")).toHaveText("$75.00");
  await expect(dialog.getByLabel("Category", { exact: true })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("quick-payment.png") });
  await dialog.getByRole("button", { name: "Cash", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Save Payment", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(search).toBeFocused();
  await expect(page.locator(".simple-family-row .status")).toHaveText("Paid");
  await search.fill("River");
  await page.getByRole("button", { name: /^River Family/ }).click();
  await dialog.getByLabel("Amount (CAD)", { exact: true }).fill("25");
  await dialog.getByRole("button", { name: "e-Transfer", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Save Payment", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".simple-family-row .status")).toHaveText(
    "Partial",
  );
  await page.goto("/expenses/new?mass=" + massPath.split("/").at(-1));
  await page
    .getByLabel("Vendor / Paid To", { exact: true })
    .fill("Fictional Catering");
  await page.getByLabel("Amount (CAD)", { exact: true }).fill("150");
  await page.getByLabel("Category", { exact: true }).selectOption("food");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Food for the November Tamil Mass");
  await expect(
    page.getByLabel("Take receipt photo", { exact: true }),
  ).toHaveAttribute("capture", "environment");
  const photoChooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Take Photo", exact: true }).click();
  await (
    await photoChooser
  ).setFiles({
    name: "handwritten-receipt.png",
    mimeType: "image/png",
    buffer: await fs.readFile("public/brand/etcf-logo.png"),
  });
  await expect(
    page.getByRole("img", {
      name: "Selected proof: handwritten-receipt.png",
      exact: true,
    }),
  ).toBeVisible();
  const uploadChooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Upload from Device", exact: true })
    .click();
  const chooser = await uploadChooser;
  expect(chooser.isMultiple()).toBe(true);
  await chooser.setFiles("public/samples/demo-receipt.pdf");
  await expect(page.locator(".receipt-thumbnail")).toHaveCount(2);
  await page.screenshot({
    path: info.outputPath("expense-with-proof.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Save Expense", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Fictional Catering", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".attachment-list>div")).toHaveCount(2);
  const expensePath = new URL(page.url()).pathname;
  await page
    .locator(".attachment-list>div")
    .filter({ hasText: "handwritten-receipt.png" })
    .getByRole("button", { name: "View", exact: true })
    .click();
  await expect(
    page.getByRole("img", {
      name: "Receipt handwritten-receipt.png",
      exact: true,
    }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("receipt-preview.png") });
  await page.getByRole("button", { name: "Close panel", exact: true }).click();
  await page.goto(massPath);
  for (const [label, value] of [
    ["Collection", "$100.00"],
    ["Expenses", "$150.00"],
    ["Net", "-$50.00"],
    ["Families paid", "1 / 3"],
  ])
    await expect(
      page
        .locator(".metric")
        .filter({
          has: page.locator("p", { hasText: new RegExp("^" + label + "$") }),
        })
        .locator("strong"),
    ).toHaveText(value);
  await page.getByRole("link", { name: "Report", exact: true }).click();
  await expect(
    page.locator(".report-totals>div").first().locator("strong"),
  ).toHaveText("$100.00");
  for (const [name, extension] of [
    ["Download PDF", ".pdf"],
    ["Export Excel", ".xlsx"],
    ["Export CSV", ".csv"],
  ]) {
    const promise = page.waitForEvent("download");
    await page.getByRole("button", { name, exact: true }).click();
    const download = await promise;
    expect(download.suggestedFilename()).toContain(extension);
    expect((await fs.stat((await download.path())!)).size).toBeGreaterThan(50);
  }
  await signOut(page);
  await page.getByRole("button", { name: /Committee member/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto(expensePath);
  await expect(
    page.getByRole("button", { name: "Save Expense", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Take Photo", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".attachment-list>div")).toHaveCount(2);
});
test("walk-in payment follows registration immediately and saved mappings survive the next month", async ({
  page,
}) => {
  await login(page);
  const first = await create(page, "Walk-in and mapping test", "2026-11-22");
  await page.getByRole("link", { name: "Import Sheet", exact: true }).click();
  await page
    .getByRole("button", { name: "Use sample registrations", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Import 3 Families", exact: true })
    .click();
  await page.getByRole("heading", { name: "3 families imported" }).waitFor();
  await page.goto(first);
  await page
    .getByRole("button", { name: "Add Walk-In Family", exact: true })
    .click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill("Walk-In Example");
  await dialog
    .getByRole("button", { name: "Add family & record payment", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Record Payment", exact: true }),
  ).toBeVisible();
  await dialog.getByLabel("Amount (CAD)", { exact: true }).fill("30");
  await dialog
    .getByRole("button", { name: "Save Payment", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  const second = await create(page, "December mapping test", "2026-12-12");
  await page.getByRole("link", { name: "Import Sheet", exact: true }).click();
  await page
    .getByRole("button", { name: "Use sample registrations", exact: true })
    .click();
  await expect(
    page.getByText("Your saved column matches were applied."),
  ).toBeVisible();
  await expect(page.locator(".mapping-grid")).toHaveCount(0);
  await page.reload();
  await page
    .getByRole("button", { name: "Use sample registrations", exact: true })
    .click();
  await expect(
    page.getByText("Your saved column matches were applied."),
  ).toBeVisible();
  const csv = (
    await fs.readFile("public/samples/registrations-demo.csv", "utf8")
  ).replace("Name and Contact Number", "Household");
  await page.goto(second + "/import");
  await page
    .getByLabel("Registration file", { exact: true })
    .setInputFiles({
      name: "changed.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv),
    });
  await expect(
    page.getByRole("heading", {
      name: "Check the column matches",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByLabel("Family / registrant name", { exact: true })
    .selectOption("Household");
  await page
    .getByRole("button", { name: "Preview registrations", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Import 3 Families", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "3 families imported" }),
  ).toBeVisible();
});
test("Viewer remains read-only and occasional administration lives in Settings", async ({
  page,
}) => {
  await login(page, "Committee member");
  await page.goto("/masses");
  await expect(
    page.getByRole("link", { name: "Add Monthly Mass", exact: true }),
  ).toHaveCount(0);
  await page.locator(".monthly-mass-card").first().click();
  await expect(
    page.getByRole("button", { name: "Add Walk-In Family", exact: true }),
  ).toHaveCount(0);
  await page.locator(".family-main").first().click();
  await expect(
    page.getByRole("button", { name: "Save Payment", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Close panel", exact: true }).click();
  for (const route of [
    "/masses/new",
    "/expenses/new",
    "/settings/users",
    "/settings/rates",
    "/settings/audit",
  ]) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: "This area is restricted" }),
    ).toBeVisible();
  }
  await page.goto("/reports");
  await expect(
    page.getByRole("button", { name: "Export summary Excel", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Export Excel", exact: true }),
  ).toHaveCount(0);
  await page.goto("/settings");
  await expect(page.getByRole("link", { name: /Users & roles/ })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("link", { name: /System settings/ }),
  ).toBeVisible();
});
