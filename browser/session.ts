import { expect, type Page } from "@playwright/test";

export async function openAsStudent(page: Page, path: string, userId = "5") {
  const response = await page.request.post("/api/switch-user", {
    form: { userId },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  await page.goto(path);
}
