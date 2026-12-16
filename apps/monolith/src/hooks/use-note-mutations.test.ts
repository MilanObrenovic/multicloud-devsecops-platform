import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { notesKeys, type NotesInfiniteData } from "@/lib/notes/queries";
import { makeNote } from "@/test/fixtures";
import { server } from "@/test/msw-server";
import { makeTestQueryClient } from "@/test/render";
import { useCreateNote, useDeleteNote } from "./use-note-mutations";

const a = makeNote({ title: "A" });
const b = makeNote({ title: "B" });

function setup() {
  const queryClient = makeTestQueryClient();
  queryClient.setQueryData<NotesInfiniteData>(notesKeys.list(20), {
    pages: [{ items: [a, b], nextCursor: null }],
    pageParams: [null],
  });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  const cachedIds = () =>
    queryClient.getQueryData<NotesInfiniteData>(notesKeys.list(20))?.pages.flatMap((page) => page.items.map((n) => n.id));
  return { queryClient, wrapper, cachedIds };
}

// Revalidation after each mutation: keep the server's list stable for assertions.
const listReturns = (items: ReturnType<typeof makeNote>[]) =>
  http.get("*/api/v1/notes", () => HttpResponse.json({ items, nextCursor: null }));

describe("useDeleteNote", () => {
  it("removes the note from the cache before the server responds (optimistic)", async () => {
    let release: () => void = () => {};
    server.use(
      http.delete("*/api/v1/notes/:id", async () => {
        await new Promise<void>((resolve) => (release = resolve));
        return new HttpResponse(null, { status: 204 });
      }),
      listReturns([b]),
    );
    const { wrapper, cachedIds } = setup();
    const { result } = renderHook(() => useDeleteNote(), { wrapper });

    result.current.mutate(a.id);

    await waitFor(() => expect(cachedIds()).toEqual([b.id]));
    expect(result.current.isPending).toBe(true);
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("rolls the cache back when the server fails", async () => {
    server.use(
      http.delete("*/api/v1/notes/:id", () =>
        HttpResponse.json({ type: "about:blank", title: "Internal Server Error", status: 500 }, { status: 500 }),
      ),
      listReturns([a, b]),
    );
    const { wrapper, cachedIds } = setup();
    const { result } = renderHook(() => useDeleteNote(), { wrapper });

    result.current.mutate(a.id);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(cachedIds()).toEqual([a.id, b.id]);
  });

  it("treats 404 as already deleted and does not roll back", async () => {
    server.use(
      http.delete("*/api/v1/notes/:id", () =>
        HttpResponse.json({ type: "about:blank", title: "Not Found", status: 404 }, { status: 404 }),
      ),
      listReturns([b]),
    );
    const { wrapper, cachedIds } = setup();
    const { result } = renderHook(() => useDeleteNote(), { wrapper });

    result.current.mutate(a.id);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(cachedIds()).toEqual([b.id]);
  });
});

describe("useCreateNote", () => {
  it("adds the created note to the top of the cached list and marks the list stale", async () => {
    const created = makeNote({ title: "New" });
    server.use(http.post("*/api/v1/notes", () => HttpResponse.json(created, { status: 201 })));
    const { queryClient, wrapper, cachedIds } = setup();
    const { result } = renderHook(() => useCreateNote(), { wrapper });

    result.current.mutate({ title: "New", content: "" });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(cachedIds()).toEqual([created.id, a.id, b.id]);
    // Mounted lists refetch on invalidation; here no list is mounted, so check the flag.
    await waitFor(() => expect(queryClient.getQueryState(notesKeys.list(20))?.isInvalidated).toBe(true));
  });
});
