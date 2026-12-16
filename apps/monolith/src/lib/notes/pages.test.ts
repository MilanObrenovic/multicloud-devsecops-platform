import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeNote } from "@/test/fixtures";
import { decodeCursor, encodeCursor } from "./cursor";
import { InvalidCursorError, loadNotesPage } from "./pages";
import { listNotes } from "./repository";

vi.mock("./repository", () => ({ listNotes: vi.fn() }));

const cursor = { createdAt: "2026-12-16 08:30:00.123456+00", id: "6f1c2a4e-3b7d-4c1a-9e2f-8d5b6a7c9e01" };

beforeEach(() => {
  vi.mocked(listNotes).mockReset();
});

describe("loadNotesPage", () => {
  it("loads the first page without a cursor and returns a null nextCursor on the last page", async () => {
    const items = [makeNote()];
    vi.mocked(listNotes).mockResolvedValue({ items, next: null });

    expect(await loadNotesPage(20, null)).toEqual({ items, nextCursor: null });
    expect(listNotes).toHaveBeenCalledWith(20, null);
  });

  it("decodes the incoming cursor and encodes the next one", async () => {
    vi.mocked(listNotes).mockResolvedValue({ items: [], next: cursor });

    const page = await loadNotesPage(5, encodeCursor(cursor));

    expect(listNotes).toHaveBeenCalledWith(5, cursor);
    expect(decodeCursor(page.nextCursor ?? "")).toEqual(cursor);
  });

  it("rejects an invalid cursor without querying the database", async () => {
    await expect(loadNotesPage(20, "garbage")).rejects.toBeInstanceOf(InvalidCursorError);
    expect(listNotes).not.toHaveBeenCalled();
  });
});
