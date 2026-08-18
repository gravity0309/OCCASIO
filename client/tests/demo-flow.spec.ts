import { expect, test } from "@playwright/test";

test("complete OCCASIO demo flow", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173");

  await expect(page.getByRole("heading", { name: "OCCASIO" })).toBeVisible();
  await page.getByRole("navigation").getByRole("button", { name: "Create Event" }).click();

  await page.getByRole("button", { name: "Load Demo" }).click();
  await expect(page.getByLabel("Name")).toHaveValue("KIET AI Hackathon");

  await page.getByRole("button", { name: /Generate Event Plan/i }).click();
  await expect(page.getByText("OPERATIONS DASHBOARD")).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("heading", { name: "KIET AI Hackathon" })).toBeVisible();
  await expect(page.getByText("Using demo fallback plan.")).toBeVisible();

  await page.getByRole("button", { name: "Judge Cancelled" }).click();
  await expect(page.getByText("CRISIS DETECTED")).toBeVisible({ timeout: 10000 });
  await expect(page.locator("span.font-semibold", { hasText: "Judge Cancelled" })).toBeVisible();
  await expect(page.locator("span.text-sm.font-semibold.text-accent", { hasText: "High" }).first()).toBeVisible();
  await expect(page.getByText("30 min", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Budget Cut by 20%" }).click();
  await expect(page.getByText("CRISIS DETECTED")).toBeVisible({ timeout: 10000 });
  await expect(page.locator("span.font-semibold", { hasText: "Budget Cut by 20%" })).toBeVisible();
  await expect(page.getByText("-₹20,000")).toBeVisible();
  await expect(page.getByText("The revised plan absorbs the cut")).toBeVisible();
});
