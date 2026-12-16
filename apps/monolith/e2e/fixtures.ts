import { test as base, expect, type APIRequestContext } from "@playwright/test";
import { Client } from "pg";

type Note = { id: string; title: string; content: string; createdAt: string; updatedAt: string };

type Fixtures = {
  /** Creates notes through the public API, oldest first. */
  seedNotes: (count: number, prefix?: string) => Promise<Note[]>;
  createNote: (title: string, content?: string) => Promise<Note>;
};

async function create(request: APIRequestContext, title: string, content = ""): Promise<Note> {
  const response = await request.post("/api/v1/notes", { data: { title, content } });
  expect(response.status()).toBe(201);
  return response.json();
}

export const test = base.extend<Fixtures>({
  // Every test starts with an empty notes table.
  page: async ({ page }, use) => {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    await client.query("TRUNCATE notes");
    await client.end();
    await use(page);
  },

  createNote: async ({ request }, use) => {
    await use((title, content) => create(request, title, content));
  },

  seedNotes: async ({ request }, use) => {
    await use(async (count, prefix = "Seeded note") => {
      const notes: Note[] = [];
      for (let i = 1; i <= count; i++) {
        notes.push(await create(request, `${prefix} ${String(i).padStart(2, "0")}`, `Body ${i}`));
      }
      return notes;
    });
  },
});

export { expect };
