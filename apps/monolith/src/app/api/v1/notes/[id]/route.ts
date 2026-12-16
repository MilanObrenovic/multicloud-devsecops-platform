import { withErrorHandling } from "@/lib/http/handler";
import { parseJsonBody } from "@/lib/http/json-body";
import { notFound, problem } from "@/lib/http/problem";
import { deleteNote, getNote, updateNote } from "@/lib/notes/repository";
import { noteIdSchema, updateNoteSchema } from "@/lib/notes/schema";

type Context = RouteContext<"/api/v1/notes/[id]">;

async function parseId(context: Context): Promise<string | null> {
  const { id } = await context.params;
  const result = noteIdSchema.safeParse(id);
  return result.success ? result.data : null;
}

const invalidId = () => problem(400, "Invalid request", { detail: "The note id must be a UUID." });

export const GET = withErrorHandling(async (_request: Request, context: Context) => {
  const id = await parseId(context);
  if (!id) return invalidId();

  const note = await getNote(id);
  return note ? Response.json(note) : notFound();
});

export const PATCH = withErrorHandling(async (request: Request, context: Context) => {
  const id = await parseId(context);
  if (!id) return invalidId();

  const body = await parseJsonBody(request, updateNoteSchema);
  if (!body.ok) return body.response;

  const note = await updateNote(id, body.data);
  return note ? Response.json(note) : notFound();
});

export const DELETE = withErrorHandling(async (_request: Request, context: Context) => {
  const id = await parseId(context);
  if (!id) return invalidId();

  const deleted = await deleteNote(id);
  return deleted ? new Response(null, { status: 204 }) : notFound();
});
