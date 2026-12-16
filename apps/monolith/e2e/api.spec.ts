import { expect, test } from "./fixtures";

// Contract checks against the running production server (see apps/openapi/quill-api.yaml).
test.describe("REST API", () => {
  test("health probes report ok", async ({ request }) => {
    expect(await (await request.get("/api/health/live")).json()).toEqual({ status: "ok" });
    expect(await (await request.get("/api/health/ready")).json()).toEqual({ status: "ok", checks: { database: "ok" } });
  });

  test("supports the documented note lifecycle and status codes", async ({ request }) => {
    const created = await request.post("/api/v1/notes", { data: { title: "API note" } });
    expect(created.status()).toBe(201);
    const note = await created.json();
    expect(created.headers()["location"]).toBe(`/api/v1/notes/${note.id}`);

    const patched = await request.patch(`/api/v1/notes/${note.id}`, { data: { content: "Edited" } });
    expect(await patched.json()).toMatchObject({ title: "API note", content: "Edited" });

    expect((await request.delete(`/api/v1/notes/${note.id}`)).status()).toBe(204);
    expect((await request.get(`/api/v1/notes/${note.id}`)).status()).toBe(404);
  });

  test("returns RFC 9457 problem details for client errors", async ({ request }) => {
    const cases = [
      { response: await request.get("/api/v1/notes/not-a-uuid"), status: 400 },
      { response: await request.get("/api/v1/notes?limit=0"), status: 400 },
      { response: await request.post("/api/v1/notes", { data: { title: "x", id: "forged" } }), status: 400 },
      { response: await request.post("/api/v1/notes", { headers: { "Content-Type": "text/plain" }, data: "hi" }), status: 415 },
      { response: await request.post("/api/v1/notes", { data: { title: "x", content: "a".repeat(600_000) } }), status: 413 },
    ];

    for (const { response, status } of cases) {
      expect(response.status()).toBe(status);
      expect(response.headers()["content-type"]).toBe("application/problem+json");
      expect(await response.json()).toMatchObject({ status, title: expect.any(String) });
    }
  });
});
