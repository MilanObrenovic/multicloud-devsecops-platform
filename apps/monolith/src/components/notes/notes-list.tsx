"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { AlertCircleIcon, NotebookPenIcon } from "lucide-react";
import { useEffect } from "react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useInView } from "@/hooks/use-in-view";
import { notesInfiniteQuery } from "@/lib/notes/queries";
import { NoteCard } from "./note-card";
import { NotesSkeleton } from "./notes-skeleton";

export function NotesList({ pageSize }: { pageSize: number }) {
  const { data, error, isPending, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery(notesInfiniteQuery(pageSize));

  // Infinite scroll: load the next page when the sentinel approaches the viewport.
  const { ref: sentinelRef, inView } = useInView<HTMLDivElement>();
  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isPending) {
    return <NotesSkeleton />;
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon />
        <AlertTitle>Could not load notes</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
        <AlertAction>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </AlertAction>
      </Alert>
    );
  }

  const notes = data.pages.flatMap((page) => page.items);

  if (notes.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <NotebookPenIcon />
          </EmptyMedia>
          <EmptyTitle>No notes yet</EmptyTitle>
          <EmptyDescription>Your notes will appear here once you add one.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <section aria-label="Notes" className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {notes.map((note) => (
          <li key={note.id}>
            <NoteCard note={note} />
          </li>
        ))}
      </ul>

      {isFetchingNextPage && <Skeleton className="h-28 w-full" aria-label="Loading more notes" />}

      {/* Sentinel for infinite scroll; the button is a keyboard- and screen-reader-friendly fallback. */}
      <div ref={sentinelRef} className="flex justify-center">
        {hasNextPage ? (
          <Button variant="outline" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
            {isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        ) : (
          <p className="text-muted-foreground text-sm">You&rsquo;ve reached the end.</p>
        )}
      </div>
    </section>
  );
}
