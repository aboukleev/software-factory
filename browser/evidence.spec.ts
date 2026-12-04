import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { test } from "@playwright/test";
import { openAsStudent } from "./session";

test("capture the requested element", async ({ page }) => {
  const { EVIDENCE_ROUTE, EVIDENCE_SELECTOR, EVIDENCE_FILE } = process.env;
  if (!EVIDENCE_ROUTE || !EVIDENCE_SELECTOR || !EVIDENCE_FILE) {
    throw new Error("Set EVIDENCE_ROUTE, EVIDENCE_SELECTOR and EVIDENCE_FILE.");
  }

  await openAsStudent(page, EVIDENCE_ROUTE, process.env.EVIDENCE_USER_ID);
  await mkdir(dirname(EVIDENCE_FILE), { recursive: true });
  await page.locator(EVIDENCE_SELECTOR).screenshot({ path: EVIDENCE_FILE });
});
