import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteNote, getNote, updateNote } from "@/lib/notes/repository";
import { makeNote } from "@/test/fixtures";
import { DELETE, GET, PATCH } from "./route";

vi.mock("@/lib/notes/repository", () => ({
  getNote: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
}));

const note = makeNote();
const url = `http://localhost/api/v1/notes/${note.id}`;
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const patch = (body: unknown) =>
  new Request(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/v1/notes/{id}", () => {
  it("returns the note", async () => {
    vi.mocked(getNote).mockResolvedValue(note);

    const response = await GET(new Request(url), context(note.id));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(note);
  });

  it("returns 404 when the note does not exist", async () => {
    vi.mocked(getNote).mockResolvedValue(null);

    expect((await GET(new Request(url), context(note.id))).status).toBe(404);
  });

  it.each(["not-a-uuid", "1 OR 1=1", ""])("rejects id %j with 400 without querying", async (id) => {
    const response = await GET(new Request(url), context(id));

    expect(response.status).toBe(400);
    expect(getNote).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/v1/notes/{id}", () => {
  it("applies a partial update", async () => {
    vi.mocked(updateNote).mockResolvedValue({ ...note, content: "new" });

    const response = await PATCH(patch({ content: "new" }), context(note.id));

    expect(response.status).toBe(200);
    expect(updateNote).toHaveBeenCalledWith(note.id, { content: "new" });
  });

  it("rejects an empty update with 400", async () => {
    expect((await PATCH(patch({}), context(note.id))).status).toBe(400);
    expect(updateNote).not.toHaveBeenCalled();
  });

  it("rejects an invalid id before reading the body", async () => {
    expect((await PATCH(patch({ title: "x" }), context("nope"))).status).toBe(400);
  });

  it("returns 404 when the note does not exist", async () => {
    vi.mocked(updateNote).mockResolvedValue(null);

    expect((await PATCH(patch({ title: "x" }), context(note.id))).status).toBe(404);
  });
});

describe("DELETE /api/v1/notes/{id}", () => {
  it("returns 204 with an empty body", async () => {
    vi.mocked(deleteNote).mockResolvedValue(true);

    const response = await DELETE(new Request(url, { method: "DELETE" }), context(note.id));

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("returns 404 when the note does not exist", async () => {
    vi.mocked(deleteNote).mockResolvedValue(false);

    expect((await DELETE(new Request(url, { method: "DELETE" }), context(note.id))).status).toBe(404);
  });

  it("rejects an invalid id with 400", async () => {
    expect((await DELETE(new Request(url, { method: "DELETE" }), context("x"))).status).toBe(400);
    expect(deleteNote).not.toHaveBeenCalled();
  });
});
