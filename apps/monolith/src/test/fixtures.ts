import type { Note, NotesPageResponse } from "@/lib/notes/types";

let sequence = 0;

/** Builds a note with unique, valid defaults. */
export function makeNote(overrides: Partial<Note> = {}): Note {
  sequence += 1;
  const id = `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`;
  return {
    id,
    title: `Note ${sequence}`,
    content: `Content ${sequence}`,
    createdAt: "2026-12-16T08:30:00.000Z",
    updatedAt: "2026-12-16T08:30:00.000Z",
    ...overrides,
  };
}

export function makePage(items: Note[], nextCursor: string | null = null): NotesPageResponse {
  return { items, nextCursor };
}
