import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/notes/api-client";
import { getQueryClient, makeQueryClient } from "./query-client";

const retry = makeQueryClient().getDefaultOptions().queries?.retry as (count: number, error: Error) => boolean;

describe("query client retry policy", () => {
  it("does not retry client errors", () => {
    expect(retry(0, new ApiError(400, { title: "Bad" }))).toBe(false);
    expect(retry(0, new ApiError(404, { title: "Missing" }))).toBe(false);
  });

  it("retries server and network errors up to twice", () => {
    expect(retry(0, new ApiError(503, { title: "Unavailable" }))).toBe(true);
    expect(retry(1, new TypeError("Failed to fetch"))).toBe(true);
    expect(retry(2, new TypeError("Failed to fetch"))).toBe(false);
  });
});

describe("query client defaults", () => {
  it("keeps data fresh for a minute to avoid refetching right after hydration", () => {
    expect(makeQueryClient().getDefaultOptions().queries?.staleTime).toBe(60_000);
  });

  it("dehydrates pending queries so streamed data reaches the client", () => {
    const shouldDehydrate = makeQueryClient().getDefaultOptions().dehydrate?.shouldDehydrateQuery;
    const pending = { state: { status: "pending" } } as Parameters<NonNullable<typeof shouldDehydrate>>[0];
    expect(shouldDehydrate?.(pending)).toBe(true);
  });

  it("creates a new client per call on the server to isolate requests", () => {
    expect(getQueryClient()).not.toBe(getQueryClient());
  });
});
