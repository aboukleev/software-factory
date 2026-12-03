import { describe, it, expect } from "vitest";
import { MAX_NOTE_LENGTH, noteDraft } from "../index";
import { saveNote } from "../index.server";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";

const NOW = new Date(2026, 9, 6, 12, 0, 0);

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

describe("noteDraft and saveNote agree", () => {
  it("accepts exactly the drafts the action accepts and refuses the rest", () => {
    const db = createTestDb();
    const base = seedBaseData(db);
    const mod = db
      .insert(schema.modules)
      .values({ courseId: base.course.id, title: "Basics", position: 1 })
      .returning()
      .get();
    const lesson = db
      .insert(schema.lessons)
      .values({ moduleId: mod.id, title: "Lesson", position: 1 })
      .returning()
      .get();

    const saveable = ["Rewatch at 4:20", "a".repeat(MAX_NOTE_LENGTH)];
    const refused = ["", "   ", "a".repeat(MAX_NOTE_LENGTH + 1)];

    for (const body of saveable) {
      expect(noteDraft(body).error).toBeNull();
      expect(saveNote(db, base.user.id, lesson.id, body, NOW)).toMatchObject({
        ok: true,
      });
    }

    for (const body of refused) {
      const draft = noteDraft(body);
      expect(draft.error).not.toBeNull();
      expect(saveNote(db, base.user.id, lesson.id, body, NOW)).toEqual({
        ok: false,
        error: draft.error,
      });
    }
  });
});
