import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("simplified screens render accessibly and without overflow", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/login");
  await page.getByRole("button", { name: /Administrator/ }).click();
  await page.locator(".metrics-grid").waitFor();
  await page.goto("/masses");
  const path = await page
    .locator(".monthly-mass-card")
    .first()
    .getAttribute("href");
  const expense = await page.evaluate(async () => {
    const request = indexedDB.open("etcf-finance-demo-v1");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return await new Promise<string>((resolve) => {
      const r = db.transaction("state").objectStore("state").get("finance");
      r.onsuccess = () =>
        resolve(
          r.result.expenses.find(
            (e: { status: string }) => e.status === "recorded",
          ).id,
        );
    });
  });
  const routes = [
    "/dashboard",
    "/masses",
    "/masses/new",
    path!,
    path + "/import",
    path + "/expenses",
    path + "/review",
    "/expenses",
    "/expenses/new",
    "/expenses/" + expense,
    "/reports",
    "/reports/year-end",
    "/settings",
    "/settings/users",
    "/settings/rates",
    "/settings/categories",
    "/settings/audit",
    "/settings/system",
    "/help",
  ];
  for (const route of routes) {
    await page.goto(route);
    await page.locator(".page-heading").waitFor();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      route,
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(route.replace(/[^a-zA-Z0-9]/g, "_") + ".png"),
      fullPage: true,
    });
    if (info.project.name === "desktop") {
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        result.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
        route,
      ).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});
