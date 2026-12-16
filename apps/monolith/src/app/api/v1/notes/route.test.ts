import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/notes/repository", () => ({
  listNotes: vi.fn(),
  createNote: vi.fn(),
}));

import { createNote, listNotes } from "@/lib/notes/repository";
import { GET, POST } from "./route";

const note = {
  id: "6f1c2a4e-3b7d-4c1a-9e2f-8d5b6a7c9e01",
  title: "Hello",
  content: "",
  createdAt: "2026-12-16T08:30:00.000Z",
  updatedAt: "2026-12-16T08:30:00.000Z",
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/v1/notes", () => {
  it("returns a page of notes with a null cursor on the last page", async () => {
    vi.mocked(listNotes).mockResolvedValue({ items: [note], next: null });

    const response = await GET(new Request("http://localhost/api/v1/notes?limit=10"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items: [note], nextCursor: null });
    expect(listNotes).toHaveBeenCalledWith(10, null);
  });

  it("rejects an out-of-range limit with field-level errors", async () => {
    const response = await GET(new Request("http://localhost/api/v1/notes?limit=1000"));

    expect(response.status).toBe(400);
    expect((await response.json()).errors[0].path).toBe("limit");
    expect(listNotes).not.toHaveBeenCalled();
  });

  it("rejects an invalid cursor without querying the database", async () => {
    const response = await GET(new Request("http://localhost/api/v1/notes?cursor=garbage"));

    expect(response.status).toBe(400);
    expect(listNotes).not.toHaveBeenCalled();
  });

  it("returns a generic 500 problem without leaking internal errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(listNotes).mockRejectedValue(new Error("connection to 10.0.0.5 refused"));

    const response = await GET(new Request("http://localhost/api/v1/notes"));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("10.0.0.5");
  });
});

describe("POST /api/v1/notes", () => {
  it("creates a note and returns 201 with a Location header", async () => {
    vi.mocked(createNote).mockResolvedValue(note);

    const response = await POST(
      new Request("http://localhost/api/v1/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Hello" }),
      }),
    );

    expect(response.status).toBe(201);
    expect(response.headers.get("location")).toBe(`/api/v1/notes/${note.id}`);
    expect(createNote).toHaveBeenCalledWith({ title: "Hello", content: "" });
  });

  it("returns 400 and does not write when validation fails", async () => {
    const response = await POST(
      new Request("http://localhost/api/v1/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "" }),
      }),
    );

    expect(response.status).toBe(400);
    expect(createNote).not.toHaveBeenCalled();
  });
});
