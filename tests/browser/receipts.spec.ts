import { test, expect } from "@playwright/test";
test("proof validation, multiple photos, removal and upload fallback work before saving", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Finance coordinator/ }).click();
  await page.locator(".metrics-grid").waitFor();
  await page.goto("/expenses/new");
  await page
    .getByLabel("Upload receipt files", { exact: true })
    .setInputFiles({
      name: "invalid.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("This is not a PDF"),
    });
  await expect(page.getByRole("alert")).toContainText("Choose a genuine PDF");
  await expect(page.locator(".receipt-thumbnail")).toHaveCount(0);
  await page
    .getByLabel("Upload receipt files", { exact: true })
    .setInputFiles([
      "public/brand/etcf-logo.png",
      "public/samples/demo-receipt.pdf",
    ]);
  await expect(page.locator(".receipt-thumbnail")).toHaveCount(2);
  await page
    .getByRole("button", {
      name: "Remove receipt demo-receipt.pdf",
      exact: true,
    })
    .click();
  await expect(page.locator(".receipt-thumbnail")).toHaveCount(1);
  await expect(
    page.getByLabel("Take receipt photo", { exact: true }),
  ).toHaveAttribute("capture", "environment");
  await expect(
    page.getByRole("button", { name: "Upload from Device", exact: true }),
  ).toBeEnabled();
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
});
