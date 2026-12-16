import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { notes, type NoteRow } from "@/db/schema";
import type { Cursor } from "./cursor";
import type { CreateNoteInput, UpdateNoteInput } from "./schema";
import type { Note } from "./types";

export type NotesPage = { items: Note[]; next: Cursor | null };

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listNotes(limit: number, after: Cursor | null): Promise<NotesPage> {
  const db = await getDb();
  // Fetch one extra row to know whether another page exists.
  const rows = await db
    .select({
      note: notes,
      // Full microsecond precision for the cursor; a JS Date only keeps milliseconds.
      cursorCreatedAt: sql<string>`${notes.createdAt}::text`,
    })
    .from(notes)
    .where(after ? sql`(${notes.createdAt}, ${notes.id}) < (${after.createdAt}::timestamptz, ${after.id}::uuid)` : undefined)
    .orderBy(desc(notes.createdAt), desc(notes.id))
    .limit(limit + 1);

  const page = rows.slice(0, limit);
  const last = page.at(-1);
  const next = rows.length > limit && last ? { createdAt: last.cursorCreatedAt, id: last.note.id } : null;
  return { items: page.map((row) => toNote(row.note)), next };
}

export async function getNote(id: string): Promise<Note | null> {
  const db = await getDb();
  const [row] = await db.select().from(notes).where(eq(notes.id, id));
  return row ? toNote(row) : null;
}

export async function createNote(input: CreateNoteInput): Promise<Note> {
  const db = await getDb();
  const [row] = await db.insert(notes).values(input).returning();
  return toNote(row);
}

export async function updateNote(id: string, input: UpdateNoteInput): Promise<Note | null> {
  const db = await getDb();
  const [row] = await db
    .update(notes)
    .set({ ...input, updatedAt: sql`now()` })
    .where(eq(notes.id, id))
    .returning();
  return row ? toNote(row) : null;
}

export async function deleteNote(id: string): Promise<boolean> {
  const db = await getDb();
  const deleted = await db.delete(notes).where(eq(notes.id, id)).returning({ id: notes.id });
  return deleted.length > 0;
}
