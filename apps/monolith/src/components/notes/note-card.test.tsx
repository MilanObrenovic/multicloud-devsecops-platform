import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { notesKeys, type NotesInfiniteData } from "@/lib/notes/queries";
import { makeNote } from "@/test/fixtures";
import { server } from "@/test/msw-server";
import { renderWithProviders } from "@/test/render";
import { NoteCard } from "./note-card";

describe("NoteCard", () => {
  it("shows the title, content and timestamp", () => {
    const note = makeNote({ title: "Groceries", content: "Milk\nEggs" });

    renderWithProviders(<NoteCard note={note} />);

    expect(screen.getByText("Groceries")).toBeInTheDocument();
    expect(screen.getByText(/Milk/)).toHaveTextContent("Milk Eggs");
    expect(document.querySelector("time")).toHaveAttribute("datetime", note.updatedAt);
  });

  it("omits the content block when the note has no content", () => {
    renderWithProviders(<NoteCard note={makeNote({ title: "Empty", content: "" })} />);

    expect(document.querySelector('[data-slot="card-content"]')).toBeNull();
  });

  it("asks for confirmation and does not delete when cancelled", async () => {
    const user = userEvent.setup();
    const note = makeNote({ title: "Keep me" });
    renderWithProviders(<NoteCard note={note} />);

    await user.click(screen.getByRole("button", { name: "Delete Keep me" }));
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("“Keep me” will be permanently deleted");

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("deletes the note after confirmation and removes it from the cache", async () => {
    const user = userEvent.setup();
    const note = makeNote({ title: "Delete me" });
    let deletedId: string | undefined;
    server.use(
      http.delete("*/api/v1/notes/:id", ({ params }) => {
        deletedId = params.id as string;
        return new HttpResponse(null, { status: 204 });
      }),
      http.get("*/api/v1/notes", () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    const { queryClient } = renderWithProviders(<NoteCard note={note} />);
    queryClient.setQueryData<NotesInfiniteData>(notesKeys.list(20), {
      pages: [{ items: [note], nextCursor: null }],
      pageParams: [null],
    });

    await user.click(screen.getByRole("button", { name: "Delete Delete me" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));

    await waitFor(() => expect(deletedId).toBe(note.id));
    expect(await screen.findByText("Note deleted")).toBeInTheDocument();
    const cached = queryClient.getQueryData<NotesInfiniteData>(notesKeys.list(20));
    expect(cached?.pages.flatMap((page) => page.items)).toEqual([]);
  });
});
