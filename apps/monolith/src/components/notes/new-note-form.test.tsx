import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { notesKeys, type NotesInfiniteData } from "@/lib/notes/queries";
import { makeNote } from "@/test/fixtures";
import { server } from "@/test/msw-server";
import { renderWithProviders } from "@/test/render";
import { NewNoteForm } from "./new-note-form";

const listHandler = http.get("*/api/v1/notes", () => HttpResponse.json({ items: [], nextCursor: null }));

describe("NewNoteForm", () => {
  it("creates a note, clears the form and adds the note to the cached list", async () => {
    const user = userEvent.setup();
    const created = makeNote({ title: "Groceries", content: "Milk" });
    let body: unknown;
    server.use(
      http.post("*/api/v1/notes", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(created, { status: 201 });
      }),
      // Revalidation after the mutation returns the server's view of the list.
      http.get("*/api/v1/notes", () => HttpResponse.json({ items: [created], nextCursor: null })),
    );
    const { queryClient } = renderWithProviders(<NewNoteForm />);
    queryClient.setQueryData<NotesInfiniteData>(notesKeys.list(20), { pages: [{ items: [], nextCursor: null }], pageParams: [null] });

    await user.type(screen.getByLabelText("Title"), "Groceries");
    await user.type(screen.getByLabelText("Content"), "Milk");
    await user.click(screen.getByRole("button", { name: "Add note" }));

    expect(await screen.findByText("Note saved")).toBeInTheDocument();
    expect(body).toEqual({ title: "Groceries", content: "Milk" });
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(screen.getByLabelText("Content")).toHaveValue("");
    const cached = queryClient.getQueryData<NotesInfiniteData>(notesKeys.list(20));
    expect(cached?.pages[0].items[0]).toEqual(created);
  });

  it("shows field errors from the API next to the matching field and keeps the input", async () => {
    const user = userEvent.setup();
    server.use(
      http.post("*/api/v1/notes", () =>
        HttpResponse.json(
          { type: "about:blank", title: "Invalid request", status: 400, errors: [{ path: "title", message: "Title is required." }] },
          { status: 400 },
        ),
      ),
      listHandler,
    );
    renderWithProviders(<NewNoteForm />);

    await user.type(screen.getByLabelText("Content"), "Draft");
    await user.click(screen.getByRole("button", { name: "Add note" }));

    expect(await screen.findByText("Title is required.")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Content")).toHaveValue("Draft");
    // Field errors are shown inline, not as a toast.
    expect(screen.queryByText("Could not save the note")).not.toBeInTheDocument();
  });

  it("shows a toast for errors that are not tied to a field", async () => {
    const user = userEvent.setup();
    server.use(
      http.post("*/api/v1/notes", () =>
        HttpResponse.json({ type: "about:blank", title: "Internal Server Error", status: 500, detail: "An unexpected error occurred." }, { status: 500 }),
      ),
      listHandler,
    );
    renderWithProviders(<NewNoteForm />);

    await user.type(screen.getByLabelText("Title"), "Hello");
    await user.click(screen.getByRole("button", { name: "Add note" }));

    expect(await screen.findByText("Could not save the note")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("Hello");
  });

  it("disables the submit button while saving to prevent duplicate notes", async () => {
    const user = userEvent.setup();
    let release: () => void = () => {};
    server.use(
      http.post("*/api/v1/notes", async () => {
        await new Promise<void>((resolve) => (release = resolve));
        return HttpResponse.json(makeNote(), { status: 201 });
      }),
      listHandler,
    );
    renderWithProviders(<NewNoteForm />);

    await user.type(screen.getByLabelText("Title"), "Once");
    await user.click(screen.getByRole("button", { name: "Add note" }));

    expect(await screen.findByRole("button", { name: "Saving…" })).toBeDisabled();
    release();
    await waitFor(() => expect(screen.getByRole("button", { name: "Add note" })).toBeEnabled());
  });
});
