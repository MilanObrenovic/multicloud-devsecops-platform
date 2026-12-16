import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** Fails on any WCAG 2.2 A/AA violation, listing each rule and its affected elements. */
async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(summary).toEqual([]);
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`accessibility (${colorScheme} mode)`, () => {
    test.use({ colorScheme });

    test("empty state", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByText("No notes yet")).toBeVisible();

      await expectNoViolations(page);
    });

    test("list with notes and a validation error", async ({ page, seedNotes }) => {
      await seedNotes(3);
      await page.goto("/");
      await page.getByRole("button", { name: "Add note" }).click();
      await expect(page.getByText("Title is required.")).toBeVisible();

      await expectNoViolations(page);
    });

    test("delete confirmation dialog", async ({ page, seedNotes }) => {
      await seedNotes(1);
      await page.goto("/");
      await page.getByRole("button", { name: /^Delete / }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();

      await expectNoViolations(page);
    });
  });
}
