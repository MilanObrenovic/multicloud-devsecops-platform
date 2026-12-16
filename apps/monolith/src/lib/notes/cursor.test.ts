import { describe, expect, it } from "vitest";
import { decodeCursor, encodeCursor } from "./cursor";

const cursor = {
  createdAt: "2026-12-16 08:30:00.123456+00",
  id: "6f1c2a4e-3b7d-4c1a-9e2f-8d5b6a7c9e01",
};

describe("cursor", () => {
  it("round-trips without losing microsecond precision", () => {
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it("produces a URL-safe value", () => {
    expect(encodeCursor(cursor)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([
    ["not base64 JSON", "%%%"],
    ["valid JSON with the wrong shape", Buffer.from('{"foo":1}').toString("base64url")],
    ["a non-UUID id", Buffer.from('{"createdAt":"x","id":"1"}').toString("base64url")],
  ])("returns null for %s", (_description, value) => {
    expect(decodeCursor(value)).toBeNull();
  });
});
