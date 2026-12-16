import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db";
import { GET } from "./route";

vi.mock("@/db", () => ({ getDb: vi.fn() }));

beforeEach(() => {
  vi.mocked(getDb).mockReset();
});

describe("GET /api/health/ready", () => {
  it("reports ok when the database answers", async () => {
    vi.mocked(getDb).mockResolvedValue({ execute: vi.fn().mockResolvedValue([]) } as never);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", checks: { database: "ok" } });
  });

  it("reports 503 when the database is unreachable", async () => {
    vi.mocked(getDb).mockResolvedValue({ execute: vi.fn().mockRejectedValue(new Error("ECONNREFUSED")) } as never);

    const response = await GET();

    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "unavailable", checks: { database: "unavailable" } });
  });
});
