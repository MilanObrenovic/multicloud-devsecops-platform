// Types and constants shared by server and client code.
// Keep this module free of server-only imports so it is safe in the browser bundle.

export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

/** The page shape returned by GET /api/v1/notes (see the OpenAPI contract). */
export type NotesPageResponse = { items: Note[]; nextCursor: string | null };

export const DEFAULT_PAGE_SIZE = 20;
export const TITLE_MAX = 200;
export const CONTENT_MAX = 100_000;
