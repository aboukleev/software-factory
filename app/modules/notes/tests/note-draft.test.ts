import { describe, it, expect } from "vitest";
import { MAX_NOTE_LENGTH, noteDraft } from "../index";

describe("noteDraft", () => {
  it("counts the trimmed body, not the whitespace around it", () => {
    expect(noteDraft("  hello  ").length).toBe(5);
  });

  it("treats an empty or whitespace-only draft as empty", () => {
    expect(noteDraft("")).toMatchObject({ empty: true, tooLong: false });
    expect(noteDraft(" \n\t ")).toMatchObject({ empty: true, tooLong: false });
  });

  it("accepts a draft of exactly the maximum length", () => {
    expect(noteDraft("a".repeat(MAX_NOTE_LENGTH))).toMatchObject({
      length: MAX_NOTE_LENGTH,
      tooLong: false,
      error: null,
    });
  });

  it("rejects a draft one character over the maximum", () => {
    expect(noteDraft("a".repeat(MAX_NOTE_LENGTH + 1))).toMatchObject({
      tooLong: true,
      error: "Note must be 2000 characters or fewer",
    });
  });

  it("ignores trailing whitespace past the limit when trimming brings it back", () => {
    expect(noteDraft(`${"a".repeat(MAX_NOTE_LENGTH)}    `)).toMatchObject({
      tooLong: false,
      error: null,
    });
  });

  it("never reports an error for a saveable draft", () => {
    expect(noteDraft("Rewatch at 4:20").error).toBeNull();
  });
});
