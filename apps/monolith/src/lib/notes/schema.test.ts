import { describe, expect, it } from "vitest";
import { createNoteSchema, listNotesQuerySchema, noteIdSchema, updateNoteSchema } from "./schema";

describe("createNoteSchema", () => {
  it("trims the title and defaults content to an empty string", () => {
    expect(createNoteSchema.parse({ title: "  Groceries  " })).toEqual({ title: "Groceries", content: "" });
  });

  it("rejects a blank title", () => {
    expect(createNoteSchema.safeParse({ title: "   " }).success).toBe(false);
  });

  it("rejects a title longer than 200 characters", () => {
    expect(createNoteSchema.safeParse({ title: "a".repeat(201) }).success).toBe(false);
  });

  it("rejects unknown fields such as id or timestamps", () => {
    expect(createNoteSchema.safeParse({ title: "x", id: "123" }).success).toBe(false);
  });
});

describe("updateNoteSchema", () => {
  it("accepts a partial update", () => {
    expect(updateNoteSchema.parse({ content: "updated" })).toEqual({ content: "updated" });
  });

  it("rejects an empty update", () => {
    expect(updateNoteSchema.safeParse({}).success).toBe(false);
  });
});

describe("listNotesQuerySchema", () => {
  it("defaults limit to 20", () => {
    expect(listNotesQuerySchema.parse({})).toEqual({ limit: 20 });
  });

  it("coerces limit from a query string", () => {
    expect(listNotesQuerySchema.parse({ limit: "5" }).limit).toBe(5);
  });

  it.each(["0", "101", "abc", "1.5"])("rejects limit=%s", (limit) => {
    expect(listNotesQuerySchema.safeParse({ limit }).success).toBe(false);
  });
});

describe("noteIdSchema", () => {
  it("accepts a UUID and rejects anything else", () => {
    expect(noteIdSchema.safeParse("6f1c2a4e-3b7d-4c1a-9e2f-8d5b6a7c9e01").success).toBe(true);
    expect(noteIdSchema.safeParse("1 OR 1=1").success).toBe(false);
  });
});
