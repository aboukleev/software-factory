import { expect, test } from "@playwright/test";
import { openAsStudent } from "./session";

const lesson = "/courses/introduction-to-typescript/lessons/1";

test("the note draft belongs to the active lesson", async ({ page }) => {
  await openAsStudent(page, lesson);
  const note = page.getByPlaceholder("Only you can read this.");
  const next = page.getByRole("link", { name: /^Next / });

  const draft = "Unsaved note from the previous lesson";
  await note.fill(draft);
  await expect(note).toHaveValue(draft);
  await page.evaluate(() =>
    document.documentElement.setAttribute("data-lesson-smoke", "")
  );
  await next.press("Enter");
  await expect(page).toHaveURL(/\/lessons\/2$/);
  await expect(page.locator("html")).toHaveAttribute("data-lesson-smoke", "");
  await expect(note).toBeVisible();
  await expect(note).toHaveValue("");
});
