import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function login(page: Page, role = "Finance coordinator") {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(role) }).click();
  await page.locator(".metrics-grid").waitFor();
}
const paper = "How do I attach a paper or handwritten receipt?";
test("help stays searchable and describes the simplified receipt workflow", async ({
  page,
}, info) => {
  await login(page);
  await page
    .getByRole("link", { name: "Open Help & FAQs", exact: true })
    .click();
  const search = page.getByRole("searchbox", { name: "Search help and FAQs" });
  await search.fill("paper receipt");
  const question = page.getByRole("button", { name: paper, exact: true });
  await expect(question).toBeVisible();
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByText(/In Add Expense, choose Take Photo/),
  ).toBeVisible();
  await page.keyboard.press("Space");
  await expect(question).toHaveAttribute("aria-expanded", "false");
  await search.fill("zzzznomatchinganswer");
  await expect(
    page.getByRole("heading", { name: "No matching answers" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(search).toBeFocused();
  await page
    .getByRole("group", { name: "FAQ topics" })
    .getByRole("button", { name: /^Expenses & proof/ })
    .click();
  await question.click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("help.png"), fullPage: true });
  if (info.project.name === "desktop") {
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations.map((v) => v.id)).toEqual([]);
  }
});
test("help preserves expense drafts and propagates intentional sign-out across tabs", async ({
  page,
}) => {
  await login(page);
  await page.goto("/expenses/new");
  await page
    .getByLabel("Vendor / Paid To", { exact: true })
    .fill("Unsaved proof expense");
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("link", { name: "Open Help & FAQs", exact: true })
    .click();
  const popup = await popupPromise;
  await popup
    .getByRole("heading", { name: "Help & FAQs", exact: true })
    .waitFor();
  await popup.goto("http://127.0.0.1:5173/help?topic=expenses#paper-invoice");
  await expect(
    popup.getByRole("button", { name: paper, exact: true }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByLabel("Vendor / Paid To", { exact: true }),
  ).toHaveValue("Unsaved proof expense");
  if ((popup.viewportSize()?.width || 1440) < 1100)
    await popup
      .getByRole("button", { name: "Open navigation", exact: true })
      .click();
  await popup.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Explore the workspace", exact: true }),
  ).toBeVisible();
  await popup.close();
});
test("Viewer help never exposes protected admin action links", async ({
  page,
}) => {
  await login(page, "Committee member");
  await page.goto("/help?topic=administration#authorize-user");
  await expect(
    page.getByRole("button", {
      name: "How do I manage users and roles?",
      exact: true,
    }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("link", { name: "Open users & access", exact: true }),
  ).toHaveCount(0);
  await page.goto("/settings/users");
  await expect(
    page.getByRole("heading", { name: "This area is restricted" }),
  ).toBeVisible();
});
