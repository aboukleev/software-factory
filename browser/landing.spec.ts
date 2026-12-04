import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function leftEdges(page: Page) {
  const logo = page.getByRole("link", { name: "Cadence" });
  const heading = page
    .getByTestId("landing-hero")
    .getByRole("heading", { level: 1 });
  await expect(heading).toContainText("Learn to code");

  const firstStat = page.getByTestId("landing-stat").first();

  const logoBox = await logo.boundingBox();
  const headingBox = await heading.boundingBox();
  const statBox = await firstStat.boundingBox();
  if (!logoBox || !headingBox || !statBox) {
    throw new Error("The header, hero and stats must all be visible.");
  }

  return { logoBox, headingBox, statBox };
}

async function expectLeftAligned(page: Page) {
  const { logoBox, headingBox, statBox } = await leftEdges(page);

  expect(Math.abs(headingBox.x - logoBox.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(statBox.x - logoBox.x)).toBeLessThanOrEqual(1);
}

test("the hero and stats hang off the header's left edge", async ({ page }) => {
  await page.goto("/");
  await expectLeftAligned(page);
});

test("the left alignment holds on a narrow viewport", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectLeftAligned(page);
});
