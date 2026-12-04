import { expect, test } from "@playwright/test";

test("the hero and stats hang off the header's left edge", async ({ page }) => {
  await page.goto("/");

  const logo = page.getByRole("link", { name: "Cadence" });
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toContainText("Learn to code");

  const firstStat = page
    .getByTestId("landing-stats")
    .locator(":scope > div > div")
    .first();

  const logoBox = await logo.boundingBox();
  const headingBox = await heading.boundingBox();
  const statBox = await firstStat.boundingBox();
  if (!logoBox || !headingBox || !statBox) {
    throw new Error("The header, hero and stats must all be visible.");
  }

  expect(Math.abs(headingBox.x - logoBox.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(statBox.x - logoBox.x)).toBeLessThanOrEqual(1);
});
