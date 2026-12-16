import { describe, expect, it } from "vitest";
import { z } from "zod";
import { notFound, problem, validationProblem } from "./problem";

describe("problem", () => {
  it("returns an RFC 9457 body with the problem+json media type", async () => {
    const response = problem(409, "Conflict", { detail: "Already exists." });

    expect(response.status).toBe(409);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(await response.json()).toEqual({ type: "about:blank", title: "Conflict", status: 409, detail: "Already exists." });
  });
});

describe("validationProblem", () => {
  it("lists each failing field with its path", async () => {
    const result = z.object({ title: z.string(), nested: z.object({ size: z.number() }) }).safeParse({ nested: {} });
    if (result.success) throw new Error("expected validation to fail");

    const body = await validationProblem(result.error).json();

    expect(body.status).toBe(400);
    expect(body.errors.map((error: { path: string }) => error.path)).toEqual(["title", "nested.size"]);
  });

  it("uses (root) for errors that are not tied to a field", async () => {
    const result = z.object({}).refine(() => false, { message: "Nope" }).safeParse({});
    if (result.success) throw new Error("expected validation to fail");

    const body = await validationProblem(result.error).json();

    expect(body.errors).toEqual([{ path: "(root)", message: "Nope" }]);
  });
});

describe("notFound", () => {
  it("returns 404 with a default or custom detail", async () => {
    expect((await notFound().json()).detail).toMatch(/does not exist/);
    expect((await notFound("Gone.").json()).detail).toBe("Gone.");
  });
});
