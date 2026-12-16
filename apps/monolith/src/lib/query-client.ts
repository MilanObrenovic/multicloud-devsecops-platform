import { defaultShouldDehydrateQuery, isServer, QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/notes/api-client";

const MAX_RETRIES = 2;

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data fetched on the server stays fresh long enough to avoid an
        // immediate refetch after hydration.
        staleTime: 60 * 1000,
        // Client errors (4xx) will not succeed on retry; only retry server and network errors.
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status < 500) && failureCount < MAX_RETRIES,
      },
      dehydrate: {
        // Also hand over queries that are still loading, so streamed data reaches the client.
        shouldDehydrateQuery: (query) => defaultShouldDehydrateQuery(query) || query.state.status === "pending",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * On the server, a new client per request keeps users' data isolated.
 * In the browser, one client is reused so the cache survives re-renders.
 */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
