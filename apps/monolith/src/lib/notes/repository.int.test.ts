import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { getDb } from "@/db";
import { notes } from "@/db/schema";
import { createNote, deleteNote, getNote, listNotes, updateNote } from "./repository";

const MISSING_ID = "00000000-0000-4000-8000-000000000000";

describe("notes repository (PostgreSQL)", () => {
  it("creates and reads a note with database-generated id and timestamps", async () => {
    const created = await createNote({ title: "Hello", content: "World" });

    expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(created.createdAt).toBe(created.updatedAt);
    expect(await getNote(created.id)).toEqual(created);
  });

  it("returns null for a note that does not exist", async () => {
    expect(await getNote(MISSING_ID)).toBeNull();
    expect(await updateNote(MISSING_ID, { title: "x" })).toBeNull();
    expect(await deleteNote(MISSING_ID)).toBe(false);
  });

  it("updates only the given fields and bumps updatedAt", async () => {
    const created = await createNote({ title: "Before", content: "Keep" });

    const updated = await updateNote(created.id, { title: "After" });

    expect(updated).toMatchObject({ title: "After", content: "Keep", createdAt: created.createdAt });
    expect(new Date(updated!.updatedAt).getTime()).toBeGreaterThan(new Date(created.updatedAt).getTime());
  });

  it("deletes a note exactly once", async () => {
    const created = await createNote({ title: "Bye", content: "" });

    expect(await deleteNote(created.id)).toBe(true);
    expect(await deleteNote(created.id)).toBe(false);
    expect(await getNote(created.id)).toBeNull();
  });

  it("pages through every note newest first without gaps or duplicates", async () => {
    for (let i = 1; i <= 7; i++) await createNote({ title: `Note ${i}`, content: "" });

    const seen: string[] = [];
    let after = null;
    let pages = 0;
    do {
      const page: Awaited<ReturnType<typeof listNotes>> = await listNotes(3, after);
      seen.push(...page.items.map((note) => note.title));
      after = page.next;
      pages += 1;
    } while (after);

    expect(pages).toBe(3);
    expect(seen).toEqual(["Note 7", "Note 6", "Note 5", "Note 4", "Note 3", "Note 2", "Note 1"]);
  });

  it("keeps pagination stable when many notes share the same timestamp", async () => {
    // Identical created_at down to the microsecond: ordering must fall back to id.
    const db = await getDb();
    await db.insert(notes).values(
      Array.from({ length: 10 }, (_, i) => ({ title: `Same time ${i}`, createdAt: sql`'2026-12-16 08:30:00.123456+00'::timestamptz` })),
    );

    const ids: string[] = [];
    let after = null;
    do {
      const page: Awaited<ReturnType<typeof listNotes>> = await listNotes(4, after);
      ids.push(...page.items.map((note) => note.id));
      after = page.next;
    } while (after);

    expect(ids).toHaveLength(10);
    expect(new Set(ids).size).toBe(10);
  });

  it("enforces length limits in the database, not only in the API", async () => {
    const db = await getDb();

    await expect(db.insert(notes).values({ title: "" })).rejects.toThrow();
    await expect(db.insert(notes).values({ title: "x".repeat(201) })).rejects.toThrow();
    await expect(db.insert(notes).values({ title: "ok", content: "x".repeat(100_001) })).rejects.toThrow();
  });
});
