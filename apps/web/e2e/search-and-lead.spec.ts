import { test, expect } from "@playwright/test";

test.describe("Search & Lead Flow", () => {
  test("searches rooms in Chennai and opens detail page", async ({ page }) => {
    await page.goto("/search?city=Chennai");
    await expect(page.getByText(/vacant rooms found/i)).toBeVisible();

    const firstCard = page.locator("article a").first();
    await firstCard.click();

    await expect(page.getByRole("button", { name: /Request Visit/i })).toBeVisible();
  });
});
