import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pools: FakePool[] = [];

class FakePool extends EventEmitter {
  constructor(readonly options: Record<string, unknown>) {
    super();
    pools.push(this);
  }
  end = vi.fn(async () => {});
}

vi.mock("pg", () => ({ Pool: FakePool }));
vi.mock("next/server", () => ({ connection: async () => {} }));

const { closeDb, getDb } = await import("./index");

beforeEach(() => {
  process.env.DATABASE_URL = "postgres://quill:secret@db.internal:5432/quill";
});

afterEach(async () => {
  await closeDb();
  pools.length = 0;
  vi.restoreAllMocks();
});

describe("getDb", () => {
  it("fails fast with a clear message when DATABASE_URL is missing", async () => {
    delete process.env.DATABASE_URL;

    await expect(getDb()).rejects.toThrow("DATABASE_URL is not set");
  });

  it("creates one pool per process and reuses it", async () => {
    const first = await getDb();
    const second = await getDb();

    expect(first).toBe(second);
    expect(pools).toHaveLength(1);
    expect(pools[0].options).toMatchObject({ application_name: "quill-monolith", max: 10 });
  });

  it("logs idle client errors instead of crashing, without leaking connection details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await getDb();

    // An "error" event without a listener would throw and crash the process.
    expect(() =>
      pools[0].emit("error", Object.assign(new Error("terminating connection"), { code: "57P01" })),
    ).not.toThrow();

    const entry = JSON.parse(log.mock.calls[0][0] as string);
    expect(entry).toEqual({ level: "error", msg: "idle database client error", code: "57P01", error: "terminating connection" });
    expect(log.mock.calls[0][0]).not.toContain("secret");
  });
});

describe("closeDb", () => {
  it("ends the pool and lets a later call create a new one", async () => {
    await getDb();
    const pool = pools[0];

    await closeDb();
    await getDb();

    expect(pool.end).toHaveBeenCalledOnce();
    expect(pools).toHaveLength(2);
  });
});
