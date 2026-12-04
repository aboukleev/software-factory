import { useState } from "react";
import { useFetcher } from "react-router";
import { Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import {
  CommentThread,
  type RenderedComment,
} from "~/components/comment-thread";
import { cn, formatRelativeTime } from "~/lib/utils";
import { MAX_NOTE_LENGTH, noteDraft } from "~/modules/notes";

export type NotebookNote = { body: string; updatedAt: string } | null;

/**
 * The Lesson Notebook: the Student's private Note and the lesson's
 * Questions & Discussion in one place at the bottom of the page. The Note
 * stays private to its Student; the Discussion around it is addressed to
 * other people.
 *
 * Presentation only. The Note form posts `intent=save-note`; the route's
 * action owns permission, validation and persistence.
 */
export function LessonNotebook({
  note,
  comments,
  currentUserId,
  canModerate,
  canPost,
  instructorName,
}: {
  note: NotebookNote;
  comments: RenderedComment[];
  currentUserId: number | null;
  /** Owning instructor or admin — may delete anyone's comment. */
  canModerate: boolean;
  canPost: boolean;
  instructorName: string;
}) {
  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <NotebookPen className="size-5 text-primary" />
          <h2 className="text-xl font-semibold">Lesson Notebook</h2>
        </div>
        <p className="mb-5 text-sm text-muted-foreground">
          Keep your own notes on this lesson, then join the discussion below.
        </p>

        {currentUserId && (
          <div className="rounded-lg border bg-muted/40 p-4">
            <NoteEditor note={note} />
          </div>
        )}

        {currentUserId && <div className="my-6 border-t" />}

        <CommentThread
          comments={comments}
          currentUserId={currentUserId}
          canModerate={canModerate}
          canPost={canPost}
          instructorName={instructorName}
        />
      </CardContent>
    </Card>
  );
}

function NoteEditor({ note }: { note: NotebookNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [body, setBody] = useState(note?.body ?? "");
  const [attemptedBody, setAttemptedBody] = useState<string | null>(null);
  const draft = noteDraft(body);
  const serverError =
    attemptedBody === body ? (fetcher.data?.error ?? null) : null;
  const error = serverError ?? (body.length > 0 ? draft.error : null);

  return (
    <fetcher.Form
      method="post"
      className="space-y-3"
      onSubmit={() => setAttemptedBody(body)}
    >
      <input type="hidden" name="intent" value="save-note" />
      <NoteEditorHeader note={note} error={error} />
      <Textarea
        name="body"
        rows={6}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Only you can read this."
        aria-label="Your notes"
        className="resize-y bg-background"
      />
      <NoteEditorFooter
        saving={fetcher.state !== "idle"}
        canSave={draft.error === null}
        error={error}
        length={draft.length}
        tooLong={draft.tooLong}
      />
    </fetcher.Form>
  );
}

function NoteEditorHeader({
  note,
  error,
}: {
  note: NotebookNote;
  error: string | null;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold">Your notes</h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          <Lock className="size-3" />
          Private
        </span>
      </div>
      {note && !error && (
        <span
          suppressHydrationWarning
          className="text-xs text-muted-foreground"
        >
          Last edited {formatRelativeTime(note.updatedAt)}
        </span>
      )}
    </div>
  );
}

function NoteEditorFooter({
  saving,
  canSave,
  error,
  length,
  tooLong,
}: {
  saving: boolean;
  canSave: boolean;
  error: string | null;
  length: number;
  tooLong: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" size="sm" disabled={saving || !canSave}>
        {saving ? "Saving..." : "Save note"}
      </Button>

      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}

      <span
        className={cn(
          "ml-auto text-xs",
          tooLong ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {length} / {MAX_NOTE_LENGTH}
      </span>
    </div>
  );
}
