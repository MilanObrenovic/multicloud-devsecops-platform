import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { makeNote, makePage } from "@/test/fixtures";
import { ApiError, notesApi } from "./api-client";

// Relative URLs need a base outside the browser.
const BASE = "http://localhost";
const server = setupServer();
let mswFetch: typeof fetch;

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
  // Wrap after MSW has patched fetch, so requests still reach the mock handlers.
  const mockedFetch = globalThis.fetch;
  mswFetch = mockedFetch;
  globalThis.fetch = (input, init) =>
    mockedFetch(typeof input === "string" && input.startsWith("/") ? `${BASE}${input}` : input, init);
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  globalThis.fetch = mswFetch;
  server.close();
});

describe("notesApi.list", () => {
  it("sends limit and cursor as query parameters", async () => {
    let url: URL | undefined;
    server.use(
      http.get(`${BASE}/api/v1/notes`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json(makePage([]));
      }),
    );

    await notesApi.list(10, "abc");

    expect(url?.searchParams.get("limit")).toBe("10");
    expect(url?.searchParams.get("cursor")).toBe("abc");
  });

  it("omits the cursor on the first page", async () => {
    let url: URL | undefined;
    server.use(
      http.get(`${BASE}/api/v1/notes`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json(makePage([]));
      }),
    );

    await notesApi.list(20, null);

    expect(url?.searchParams.has("cursor")).toBe(false);
  });
});

describe("notesApi.create", () => {
  it("posts JSON and returns the created note", async () => {
    const note = makeNote({ title: "Hello" });
    server.use(
      http.post(`${BASE}/api/v1/notes`, async ({ request }) => {
        expect(request.headers.get("content-type")).toBe("application/json");
        expect(await request.json()).toEqual({ title: "Hello", content: "" });
        return HttpResponse.json(note, { status: 201 });
      }),
    );

    expect(await notesApi.create({ title: "Hello", content: "" })).toEqual(note);
  });

  it("throws ApiError carrying the problem details", async () => {
    server.use(
      http.post(`${BASE}/api/v1/notes`, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Invalid request", status: 400, errors: [{ path: "title", message: "Required" }] },
          { status: 400 },
        ),
      ),
    );

    const error = await notesApi.create({ title: "", content: "" }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect((error as ApiError).problem.errors).toEqual([{ path: "title", message: "Required" }]);
  });
});

describe("notesApi.remove", () => {
  it("resolves on 204 No Content and encodes the id", async () => {
    let path = "";
    server.use(
      http.delete(`${BASE}/api/v1/notes/:id`, ({ request }) => {
        path = new URL(request.url).pathname;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(notesApi.remove("a/b")).resolves.toBeUndefined();
    expect(path).toBe("/api/v1/notes/a%2Fb");
  });

  it("sends the request with keepalive so it survives leaving the page", async () => {
    server.use(http.delete(`${BASE}/api/v1/notes/:id`, () => new HttpResponse(null, { status: 204 })));
    // MSW rebuilds requests without the keepalive flag, so assert on the fetch options.
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    await notesApi.remove("x");

    expect(fetchSpy).toHaveBeenCalledWith("/api/v1/notes/x", expect.objectContaining({ method: "DELETE", keepalive: true }));
    fetchSpy.mockRestore();
  });

  it("falls back to a generic message when the error body is not JSON", async () => {
    server.use(http.delete(`${BASE}/api/v1/notes/:id`, () => new HttpResponse("Bad gateway", { status: 502 })));

    await expect(notesApi.remove("x")).rejects.toMatchObject({ status: 502, message: "Request failed (502)." });
  });
});
