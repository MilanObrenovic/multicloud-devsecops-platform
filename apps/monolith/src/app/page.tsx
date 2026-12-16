import { Suspense } from "react";
import { NewNoteForm } from "@/components/notes/new-note-form";
import { NotesSection } from "@/components/notes/notes-section";
import { NotesSkeleton } from "@/components/notes/notes-skeleton";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Quill</h1>
        <p className="text-muted-foreground text-sm">Your notes, everywhere.</p>
      </header>
      <NewNoteForm />
      {/* The static shell renders immediately; the first page of notes streams in. */}
      <Suspense fallback={<NotesSkeleton />}>
        <NotesSection />
      </Suspense>
    </main>
  );
}
