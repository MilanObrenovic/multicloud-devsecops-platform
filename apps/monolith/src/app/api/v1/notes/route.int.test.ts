import { describe, expect, it } from "vitest";
import type { Note, NotesPageResponse } from "@/lib/notes/types";
import { DELETE, GET as GET_ONE, PATCH } from "./[id]/route";
import { GET, POST } from "./route";

const base = "http://localhost/api/v1/notes";
const json = (method: string, body: unknown, url = base) =>
  new Request(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function create(title: string): Promise<Note> {
  const response = await POST(json("POST", { title }));
  expect(response.status).toBe(201);
  return response.json();
}

describe("notes API against PostgreSQL", () => {
  it("supports the full create, read, update and delete lifecycle", async () => {
    const created = await create("Lifecycle");
    const url = `${base}/${created.id}`;

    expect(await (await GET_ONE(new Request(url), ctx(created.id))).json()).toEqual(created);

    const patched = await PATCH(json("PATCH", { content: "Edited" }, url), ctx(created.id));
    expect(await patched.json()).toMatchObject({ id: created.id, title: "Lifecycle", content: "Edited" });

    expect((await DELETE(new Request(url, { method: "DELETE" }), ctx(created.id))).status).toBe(204);
    expect((await GET_ONE(new Request(url), ctx(created.id))).status).toBe(404);
  });

  it("walks every page through opaque API cursors", async () => {
    for (let i = 1; i <= 5; i++) await create(`Paged ${i}`);

    const titles: string[] = [];
    let cursor: string | null = null;
    do {
      const url = new URL(base);
      url.searchParams.set("limit", "2");
      if (cursor) url.searchParams.set("cursor", cursor);
      const page = (await (await GET(new Request(url))).json()) as NotesPageResponse;
      titles.push(...page.items.map((note) => note.title));
      cursor = page.nextCursor;
    } while (cursor);

    expect(titles).toEqual(["Paged 5", "Paged 4", "Paged 3", "Paged 2", "Paged 1"]);
  });

  it("stores input safely: SQL-like and HTML content is returned verbatim", async () => {
    const payload = `'); DROP TABLE notes; -- <script>alert(1)</script>`;

    const created = await create(payload);

    expect(created.title).toBe(payload);
    expect((await GET(new Request(base))).status).toBe(200);
  });
});
