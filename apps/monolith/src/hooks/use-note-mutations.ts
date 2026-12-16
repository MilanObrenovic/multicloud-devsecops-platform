"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, notesApi } from "@/lib/notes/api-client";
import { notesKeys, prependNote, removeNote, type NotesInfiniteData } from "@/lib/notes/queries";
import type { CreateNoteInput } from "@/lib/notes/schema";

export function useCreateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateNoteInput) => notesApi.create(input),
    onSuccess: (note) => {
      // Show the new note immediately, then reconcile with the server.
      queryClient.setQueriesData<NotesInfiniteData>({ queryKey: notesKeys.lists() }, (data) =>
        prependNote(data, note),
      );
      toast.success("Note saved");
    },
    onError: (error) => {
      // Field-level validation errors are shown inline by the form.
      if (!(error instanceof ApiError && error.problem.errors?.length)) {
        toast.error("Could not save the note", { description: error.message });
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: notesKeys.lists() }),
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => notesApi.remove(id),
    // Optimistic update: remove the note right away and roll back if the request fails.
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: notesKeys.lists() });
      const previous = queryClient.getQueriesData<NotesInfiniteData>({ queryKey: notesKeys.lists() });
      queryClient.setQueriesData<NotesInfiniteData>({ queryKey: notesKeys.lists() }, (data) => removeNote(data, id));
      return { previous };
    },
    onError: (error, _id, context) => {
      // A 404 means the note is already gone, which is the desired end state.
      if (error instanceof ApiError && error.status === 404) return;
      for (const [queryKey, data] of context?.previous ?? []) {
        queryClient.setQueryData(queryKey, data);
      }
      toast.error("Could not delete the note", { description: error.message });
    },
    onSuccess: () => toast.success("Note deleted"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notesKeys.lists() }),
  });
}
