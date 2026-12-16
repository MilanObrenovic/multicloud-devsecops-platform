import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadNotesPage } from "@/lib/notes/pages";
import { makeNote, makePage } from "@/test/fixtures";
import { makeTestQueryClient } from "@/test/render";
import { NotesSection } from "./notes-section";

vi.mock("@/lib/notes/pages", () => ({ loadNotesPage: vi.fn() }));

beforeEach(() => {
  vi.mocked(loadNotesPage).mockReset();
});

describe("NotesSection (Server Component)", () => {
  it("prefetches the first page on the server and hydrates it without a client request", async () => {
    vi.mocked(loadNotesPage).mockResolvedValue(makePage([makeNote({ title: "From the server" })]));

    // MSW fails the test on any unhandled request, so a client-side fetch would be caught.
    const ui = await NotesSection();
    render(<QueryClientProvider client={makeTestQueryClient()}>{ui}</QueryClientProvider>);

    expect(screen.getByText("From the server")).toBeInTheDocument();
    expect(loadNotesPage).toHaveBeenCalledWith(20, null);
  });

  it("does not hydrate a failed prefetch, leaving the client to fetch and report the error", async () => {
    vi.mocked(loadNotesPage).mockRejectedValue(new Error("database unavailable"));

    const ui = await NotesSection();
    const queries = (ui.props as { state: { queries: unknown[] } }).state.queries;

    expect(queries).toEqual([]);
  });
});
