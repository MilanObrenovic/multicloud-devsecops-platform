import "server-only";
import { decodeCursor, encodeCursor } from "./cursor";
import { listNotes } from "./repository";
import type { NotesPageResponse } from "./types";

export class InvalidCursorError extends Error {
  constructor() {
    super("The cursor is invalid.");
  }
}

/**
 * Loads one page of notes from the database in the public API shape.
 * Shared by the REST endpoint and server-side prefetching, so both always agree.
 */
export async function loadNotesPage(limit: number, cursor: string | null): Promise<NotesPageResponse> {
  const after = cursor ? decodeCursor(cursor) : null;
  if (cursor && !after) {
    throw new InvalidCursorError();
  }
  const { items, next } = await listNotes(limit, after);
  return { items, nextCursor: next ? encodeCursor(next) : null };
}
