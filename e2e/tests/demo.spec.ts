import { expect, test } from "@playwright/test";

test("demo workspace shows analytics, pipeline, library and team", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore the live demo" }).click();
  await expect(page).toHaveURL(/\/recruiter$/);
  await expect(page.getByRole("heading", { name: "Northwind Labs" })).toBeVisible();
  await expect(page.getByText("Score distribution")).toBeVisible();

  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Candidates" }).click();
  await page.getByRole("tab", { name: /Hired/ }).click();
  await expect(page.locator("li").filter({ has: page.getByLabel(/Stage for/) }).first()).toBeVisible();

  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Tests" }).click();
  await page.locator(`a[href^="/recruiter/a/"]`, { hasText: "Backend Engineer screen" }).filter({ visible: true }).first().click();
  await page.getByRole("tab", { name: "Analytics" }).click();
  await expect(page.getByText("Questions, hardest first")).toBeVisible();

  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Question library" }).click();
  await expect(page.getByText("Answer:").first()).toBeVisible();

  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Team" }).click();
  await expect(page.getByText("Sam Lee")).toBeVisible();
});
