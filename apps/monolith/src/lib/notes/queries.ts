import { infiniteQueryOptions, type InfiniteData } from "@tanstack/react-query";
import { notesApi } from "./api-client";
import { DEFAULT_PAGE_SIZE, type Note, type NotesPageResponse } from "./types";

/** Query key factory: every notes query lives under ["notes"] for easy invalidation. */
export const notesKeys = {
  all: ["notes"] as const,
  lists: () => [...notesKeys.all, "list"] as const,
  list: (pageSize: number) => [...notesKeys.lists(), { pageSize }] as const,
};

export type NotesInfiniteData = InfiniteData<NotesPageResponse, string | null>;

/** Options for the infinite notes list; used on the client and for server prefetching. */
export const notesInfiniteQuery = (pageSize = DEFAULT_PAGE_SIZE) =>
  infiniteQueryOptions({
    queryKey: notesKeys.list(pageSize),
    queryFn: ({ pageParam, signal }) => notesApi.list(pageSize, pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

/** Adds a newly created note to the top of the first page. */
export function prependNote(data: NotesInfiniteData | undefined, note: Note): NotesInfiniteData | undefined {
  if (!data || data.pages.length === 0) return data;
  const [first, ...rest] = data.pages;
  return { ...data, pages: [{ ...first, items: [note, ...first.items] }, ...rest] };
}

/** Removes a note from whichever page contains it. */
export function removeNote(data: NotesInfiniteData | undefined, id: string): NotesInfiniteData | undefined {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({ ...page, items: page.items.filter((note) => note.id !== id) })),
  };
}
