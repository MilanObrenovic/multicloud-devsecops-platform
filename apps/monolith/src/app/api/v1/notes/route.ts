import { withErrorHandling } from "@/lib/http/handler";
import { parseJsonBody } from "@/lib/http/json-body";
import { problem, validationProblem } from "@/lib/http/problem";
import { InvalidCursorError, loadNotesPage } from "@/lib/notes/pages";
import { createNote } from "@/lib/notes/repository";
import { createNoteSchema, listNotesQuerySchema } from "@/lib/notes/schema";

export const GET = withErrorHandling(async (request: Request) => {
  const searchParams = new URL(request.url).searchParams;
  const parsed = listNotesQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    return validationProblem(parsed.error);
  }

  try {
    const { limit, cursor } = parsed.data;
    return Response.json(await loadNotesPage(limit, cursor ?? null));
  } catch (error) {
    if (error instanceof InvalidCursorError) {
      return problem(400, "Invalid request", { detail: error.message });
    }
    throw error;
  }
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
