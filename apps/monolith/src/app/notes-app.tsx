"use client";

import { AlertCircleIcon, NotebookPenIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

type Problem = { title: string; detail?: string; errors?: { path: string; message: string }[] };

type FieldErrors = Partial<Record<"title" | "content", string>>;

async function readProblem(response: Response): Promise<Problem> {
  try {
    return (await response.json()) as Problem;
  } catch {
    return { title: `Request failed (${response.status}).` };
  }
}

const describe = (problem: Problem) => problem.detail ?? problem.title;

type PageResult = { ok: true; items: Note[]; nextCursor: string | null } | { ok: false; error: string };

async function fetchNotesPage(cursor: string | null): Promise<PageResult> {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor) params.set("cursor", cursor);

  let response: Response;
  try {
    response = await fetch(`/api/v1/notes?${params}`);
  } catch {
    return { ok: false, error: "Could not reach the server." };
  }
  if (!response.ok) {
    return { ok: false, error: describe(await readProblem(response)) };
  }
  const page = (await response.json()) as { items: Note[]; nextCursor: string | null };
  return { ok: true, ...page };
}

export function NotesApp() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchNotesPage(null).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setNotes(result.items);
        setNextCursor(result.nextCursor);
      } else {
        setLoadError(result.error);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLoadMore() {
    if (!nextCursor) return;
    const result = await fetchNotesPage(nextCursor);
    if (!result.ok) {
      toast.error("Could not load more notes", { description: result.error });
      return;
    }
    setNotes((current) => [...current, ...result.items]);
    setNextCursor(result.nextCursor);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setSaving(true);

    try {
      const response = await fetch("/api/v1/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      if (!response.ok) {
        const problem = await readProblem(response);
        const errors: FieldErrors = {};
        for (const error of problem.errors ?? []) {
          if (error.path === "title" || error.path === "content") errors[error.path] = error.message;
        }
        setFieldErrors(errors);
        if (Object.keys(errors).length === 0) {
          toast.error("Could not save the note", { description: describe(problem) });
        }
        return;
      }
      const note = (await response.json()) as Note;
      setNotes((current) => [note, ...current]);
      setTitle("");
      setContent("");
      toast.success("Note saved");
    } catch {
      toast.error("Could not reach the server");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const response = await fetch(`/api/v1/notes/${id}`, { method: "DELETE" });
      if (!response.ok && response.status !== 404) {
        toast.error("Could not delete the note", { description: describe(await readProblem(response)) });
        return;
      }
      setNotes((current) => current.filter((note) => note.id !== id));
      toast.success("Note deleted");
    } catch {
      toast.error("Could not reach the server");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>New note</CardTitle>
          <CardDescription>Capture an idea before it gets away.</CardDescription>
        </CardHeader>
        <form onSubmit={handleCreate} noValidate>
          <CardContent>
            <FieldGroup>
              <Field data-invalid={fieldErrors.title ? true : undefined}>
                <FieldLabel htmlFor="note-title">Title</FieldLabel>
                <Input
                  id="note-title"
                  value={title}
                  maxLength={200}
                  placeholder="Groceries"
                  aria-invalid={fieldErrors.title ? true : undefined}
                  onChange={(event) => setTitle(event.target.value)}
                />
                {fieldErrors.title && <FieldError>{fieldErrors.title}</FieldError>}
              </Field>
              <Field data-invalid={fieldErrors.content ? true : undefined}>
                <FieldLabel htmlFor="note-content">Content</FieldLabel>
                <Textarea
                  id="note-content"
                  value={content}
                  rows={4}
                  placeholder="Write something…"
                  aria-invalid={fieldErrors.content ? true : undefined}
                  onChange={(event) => setContent(event.target.value)}
                />
                {fieldErrors.content && <FieldError>{fieldErrors.content}</FieldError>}
              </Field>
            </FieldGroup>
          </CardContent>
          <CardFooter className="mt-6">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Add note"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      {loadError && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Could not load notes</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading notes">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-28 w-full" />
          ))}
        </div>
      ) : notes.length === 0 && !loadError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <NotebookPenIcon />
            </EmptyMedia>
            <EmptyTitle>No notes yet</EmptyTitle>
            <EmptyDescription>Your notes will appear here once you add one.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-4">
          {notes.map((note) => (
            <li key={note.id}>
              <Card>
                <CardHeader>
                  <CardTitle className="break-words">{note.title}</CardTitle>
                  <CardDescription>
                    <time dateTime={note.updatedAt}>{new Date(note.updatedAt).toLocaleString()}</time>
                  </CardDescription>
                  <CardAction>
                    <AlertDialog>
                      <AlertDialogTrigger
                        render={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${note.title}`} />}
                      >
                        <Trash2Icon />
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this note?</AlertDialogTitle>
                          <AlertDialogDescription>
                            &ldquo;{note.title}&rdquo; will be permanently deleted. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction variant="destructive" onClick={() => handleDelete(note.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </CardAction>
                </CardHeader>
                {note.content && (
                  <CardContent>
                    <p className="text-sm whitespace-pre-wrap break-words">{note.content}</p>
                  </CardContent>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {nextCursor && (
        <Button variant="outline" className="self-center" onClick={handleLoadMore}>
          Load more
        </Button>
      )}
    </div>
  );
}
