import { query } from "@/lib/db";
import { type Cursor } from "./cursor";
import type { CreateNoteInput, UpdateNoteInput } from "./schema";

export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

type NoteRow = {
  id: string;
  title: string;
  content: string;
  created_at: Date;
  updated_at: Date;
};

const COLUMNS = "id, title, content, created_at, updated_at";

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function listNotes(limit: number, after: Cursor | null): Promise<{ items: Note[]; next: Cursor | null }> {
  // Fetch one extra row to know whether another page exists.
  const params: unknown[] = [limit + 1];
  let where = "";
  if (after) {
    params.push(after.createdAt, after.id);
    where = "WHERE (created_at, id) < ($2::timestamptz, $3::uuid)";
  }

  const { rows } = await query<NoteRow & { cursor_created_at: string }>(
    `SELECT ${COLUMNS}, created_at::text AS cursor_created_at
       FROM notes
       ${where}
      ORDER BY created_at DESC, id DESC
      LIMIT $1`,
    params,
  );

  const page = rows.slice(0, limit);
  const last = page.at(-1);
  const next = rows.length > limit && last ? { createdAt: last.cursor_created_at, id: last.id } : null;
  return { items: page.map(toNote), next };
}

export async function getNote(id: string): Promise<Note | null> {
  const { rows } = await query<NoteRow>(`SELECT ${COLUMNS} FROM notes WHERE id = $1`, [id]);
  return rows[0] ? toNote(rows[0]) : null;
}

export async function createNote(input: CreateNoteInput): Promise<Note> {
  const { rows } = await query<NoteRow>(
    `INSERT INTO notes (title, content) VALUES ($1, $2) RETURNING ${COLUMNS}`,
    [input.title, input.content],
  );
  return toNote(rows[0]);
}

export async function updateNote(id: string, input: UpdateNoteInput): Promise<Note | null> {
  const { rows } = await query<NoteRow>(
    `UPDATE notes
        SET title = COALESCE($2, title),
            content = COALESCE($3, content),
            updated_at = now()
      WHERE id = $1
  RETURNING ${COLUMNS}`,
    [id, input.title ?? null, input.content ?? null],
  );
  return rows[0] ? toNote(rows[0]) : null;
}

export async function deleteNote(id: string): Promise<boolean> {
  const { rowCount } = await query("DELETE FROM notes WHERE id = $1", [id]);
  return (rowCount ?? 0) > 0;
}
