"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateNote } from "@/hooks/use-note-mutations";
import { ApiError } from "@/lib/notes/api-client";
import { CONTENT_MAX, TITLE_MAX } from "@/lib/notes/types";

type FieldName = "title" | "content";

/** Maps RFC 9457 field errors from the API onto form fields. */
function fieldErrorsOf(error: Error | null): Partial<Record<FieldName, string>> {
  if (!(error instanceof ApiError)) return {};
  const errors: Partial<Record<FieldName, string>> = {};
  for (const { path, message } of error.problem.errors ?? []) {
    if (path === "title" || path === "content") errors[path] = message;
  }
  return errors;
}

export function NewNoteForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const createNote = useCreateNote();
  const errors = fieldErrorsOf(createNote.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createNote.mutate(
      { title, content },
      {
        onSuccess: () => {
          setTitle("");
          setContent("");
        },
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New note</CardTitle>
        <CardDescription>Capture an idea before it gets away.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit} noValidate>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={errors.title ? true : undefined}>
              <FieldLabel htmlFor="note-title">Title</FieldLabel>
              <Input
                id="note-title"
                value={title}
                maxLength={TITLE_MAX}
                placeholder="Groceries"
                aria-invalid={errors.title ? true : undefined}
                onChange={(event) => setTitle(event.target.value)}
              />
              {errors.title && <FieldError>{errors.title}</FieldError>}
            </Field>
            <Field data-invalid={errors.content ? true : undefined}>
              <FieldLabel htmlFor="note-content">Content</FieldLabel>
              <Textarea
                id="note-content"
                value={content}
                rows={4}
                maxLength={CONTENT_MAX}
                placeholder="Write something…"
                aria-invalid={errors.content ? true : undefined}
                onChange={(event) => setContent(event.target.value)}
              />
              {errors.content && <FieldError>{errors.content}</FieldError>}
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6">
          <Button type="submit" disabled={createNote.isPending}>
            {createNote.isPending ? "Saving…" : "Add note"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
