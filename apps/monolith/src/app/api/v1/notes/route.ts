import { withErrorHandling } from "@/lib/http/handler";
import { parseJsonBody } from "@/lib/http/json-body";
import { problem, validationProblem } from "@/lib/http/problem";
import { decodeCursor, encodeCursor } from "@/lib/notes/cursor";
import { createNote, listNotes } from "@/lib/notes/repository";
import { createNoteSchema, listNotesQuerySchema } from "@/lib/notes/schema";

export const GET = withErrorHandling(async (request: Request) => {
  const searchParams = new URL(request.url).searchParams;
  const parsed = listNotesQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    return validationProblem(parsed.error);
  }

  const { limit, cursor } = parsed.data;
  const after = cursor ? decodeCursor(cursor) : null;
  if (cursor && !after) {
    return problem(400, "Invalid request", { detail: "The cursor is invalid." });
  }

  const { items, next } = await listNotes(limit, after);
  return Response.json({ items, nextCursor: next ? encodeCursor(next) : null });
});

export const POST = withErrorHandling(async (request: Request) => {
  const body = await parseJsonBody(request, createNoteSchema);
  if (!body.ok) {
    return body.response;
  }

  const note = await createNote(body.data);
  return Response.json(note, {
    status: 201,
    headers: { Location: `/api/v1/notes/${note.id}` },
  });
});
