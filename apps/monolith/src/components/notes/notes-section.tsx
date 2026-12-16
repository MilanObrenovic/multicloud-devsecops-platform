import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { loadNotesPage } from "@/lib/notes/pages";
import { notesInfiniteQuery } from "@/lib/notes/queries";
import { DEFAULT_PAGE_SIZE } from "@/lib/notes/types";
import { makeQueryClient } from "@/lib/query-client";
import { NotesList } from "./notes-list";

/**
 * Server Component: prefetches the first page straight from the database and
 * hands it to the client cache, so the list renders without a loading round trip.
 */
export async function NotesSection() {
  const queryClient = makeQueryClient();

  // Same query key as the client, but read directly from the database instead of over HTTP.
  // If this fails, nothing is dehydrated and the client fetches and shows the error itself.
  await queryClient.prefetchInfiniteQuery({
    ...notesInfiniteQuery(DEFAULT_PAGE_SIZE),
    queryFn: ({ pageParam }) => loadNotesPage(DEFAULT_PAGE_SIZE, pageParam),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <NotesList pageSize={DEFAULT_PAGE_SIZE} />
    </HydrationBoundary>
  );
}
