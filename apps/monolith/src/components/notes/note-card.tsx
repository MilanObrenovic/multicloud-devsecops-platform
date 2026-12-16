"use client";

import { Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDeleteNote } from "@/hooks/use-note-mutations";
import type { Note } from "@/lib/notes/types";
import { LocalTime } from "./local-time";

export function NoteCard({ note }: { note: Note }) {
  const deleteNote = useDeleteNote();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="wrap-break-word">{note.title}</CardTitle>
        <CardDescription>
          <LocalTime iso={note.updatedAt} />
        </CardDescription>
        <CardAction>
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${note.title}`} />}>
              <Trash2Icon />
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this note?</AlertDialogTitle>
                <AlertDialogDescription>
                  &ldquo;{note.title}&rdquo; will be permanently deleted. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => deleteNote.mutate(note.id)}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardAction>
      </CardHeader>
      {note.content && (
        <CardContent>
          <p className="text-sm whitespace-pre-wrap wrap-break-word">{note.content}</p>
        </CardContent>
      )}
    </Card>
  );
}
