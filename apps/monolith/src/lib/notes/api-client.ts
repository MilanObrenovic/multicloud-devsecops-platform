import type { Problem } from "@/lib/http/problem";
import type { CreateNoteInput } from "./schema";
import type { Note, NotesPageResponse } from "./types";

/** An error response from the API, carrying the RFC 9457 problem details. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: Pick<Problem, "title" | "detail" | "errors">,
  ) {
    super(problem.detail ?? problem.title);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    let problem: ApiError["problem"];
    try {
      problem = await response.json();
    } catch {
      problem = { title: `Request failed (${response.status}).` };
    }
    throw new ApiError(response.status, problem);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const notesApi = {
  list(limit: number, cursor: string | null, signal?: AbortSignal) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) params.set("cursor", cursor);
    return request<NotesPageResponse>(`/api/v1/notes?${params}`, { signal });
  },

  create(input: CreateNoteInput) {
    return request<Note>("/api/v1/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  },

  remove(id: string) {
    // The note disappears from the list before the server confirms (optimistic update).
    // keepalive lets the request finish if the user reloads or leaves the page meanwhile.
    return request<void>(`/api/v1/notes/${encodeURIComponent(id)}`, { method: "DELETE", keepalive: true });
  },
};
