import { describe, expect, it } from "vitest";
import { notesKeys, prependNote, removeNote, type NotesInfiniteData } from "./queries";
import type { Note } from "./types";

const note = (id: string): Note => ({
  id,
  title: `Note ${id}`,
  content: "",
  createdAt: "2026-12-16T08:30:00.000Z",
  updatedAt: "2026-12-16T08:30:00.000Z",
});

const data: NotesInfiniteData = {
  pages: [
    { items: [note("a"), note("b")], nextCursor: "c1" },
    { items: [note("c")], nextCursor: null },
  ],
  pageParams: [null, "c1"],
};

describe("notesKeys", () => {
  it("nests list keys under the shared root for invalidation", () => {
    expect(notesKeys.list(20).slice(0, 2)).toEqual([...notesKeys.lists()]);
    expect(notesKeys.lists()[0]).toBe(notesKeys.all[0]);
  });
});

describe("prependNote", () => {
  it("adds the note to the top of the first page only", () => {
    const result = prependNote(data, note("new"));
    expect(result?.pages[0].items.map((n) => n.id)).toEqual(["new", "a", "b"]);
    expect(result?.pages[1]).toBe(data.pages[1]);
  });

  it("does not mutate the cached data", () => {
    prependNote(data, note("new"));
    expect(data.pages[0].items).toHaveLength(2);
  });

  it("leaves an empty cache untouched", () => {
    expect(prependNote(undefined, note("new"))).toBeUndefined();
  });
});

describe("removeNote", () => {
  it("removes the note from whichever page contains it", () => {
    const result = removeNote(data, "c");
    expect(result?.pages.map((page) => page.items.map((n) => n.id))).toEqual([["a", "b"], []]);
  });

  it("keeps cursors so pagination continues to work", () => {
    expect(removeNote(data, "a")?.pages.map((page) => page.nextCursor)).toEqual(["c1", null]);
  });
});
