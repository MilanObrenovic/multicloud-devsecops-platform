import type { ZodError } from "zod";

/** Problem Details for HTTP APIs (RFC 9457). */
export type Problem = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: { path: string; message: string }[];
};

export function problem(status: number, title: string, extra: Partial<Problem> = {}): Response {
  const body: Problem = { type: "about:blank", title, status, ...extra };
  return Response.json(body, {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });
}

export function validationProblem(error: ZodError): Response {
  return problem(400, "Invalid request", {
    detail: "One or more fields failed validation.",
    errors: error.issues.map((issue) => ({
      path: issue.path.join(".") || "(root)",
      message: issue.message,
    })),
  });
}

export const notFound = (detail = "The requested resource does not exist.") =>
  problem(404, "Not Found", { detail });
