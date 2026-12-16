import { unstable_rethrow } from "next/navigation";
import { problem } from "./problem";

/**
 * Wraps a route handler so unexpected errors are logged server-side and the
 * client receives a generic RFC 9457 response without internal details.
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await handler(...args);
    } catch (error) {
      // Next.js signals control flow (prerender bailouts, notFound) by throwing; let those propagate.
      unstable_rethrow(error);

      console.error(
        JSON.stringify({
          level: "error",
          msg: "unhandled error in route handler",
          error: error instanceof Error ? { name: error.name, message: error.message } : String(error),
        }),
      );
      return problem(500, "Internal Server Error", { detail: "An unexpected error occurred." });
    }
  };
}
