import { expect, test } from "@playwright/test";

test("guest dashboard offers local use and a sign-in path", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Watch Time" })).toBeVisible();
  await page.getByRole("link", { name: "Continue as Guest" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back, Guest" })).toBeVisible();
  await expect(page.getByText("Guest activity stays in this browser until you sign in.")).toBeVisible();
  await page.getByRole("link", { name: "Sign in to sync" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("guest up-next route renders a stable empty state", async ({ page }) => {
  await page.goto("/up-next");

  await expect(page.getByRole("heading", { name: "Up Next" })).toBeVisible();
  await expect(page.getByText("No episodes are waiting for you.")).toBeVisible();
});
