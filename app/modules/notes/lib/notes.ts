export const MAX_NOTE_LENGTH = 2000;

export type NoteDraft = {
  /** The length the Note will be saved at, after trimming surrounding whitespace. */
  length: number;
  empty: boolean;
  tooLong: boolean;
  /** What is wrong with the draft, or null when it can be saved. */
  error: string | null;
};

/**
 * The rules a Note must satisfy, for showing live feedback as the Student
 * types. Mirrors `saveNote`, so a draft with no error is one the action will
 * accept and a draft with an error is one it will refuse.
 */
export function noteDraft(body: string): NoteDraft {
  const length = body.trim().length;
  const empty = length === 0;
  const tooLong = length > MAX_NOTE_LENGTH;

  return {
    length,
    empty,
    tooLong,
    error: empty
      ? "Write something before saving your note"
      : tooLong
        ? `Note must be ${MAX_NOTE_LENGTH} characters or fewer`
        : null,
  };
}
