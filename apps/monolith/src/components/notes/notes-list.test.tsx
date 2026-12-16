import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { makeNote, makePage } from "@/test/fixtures";
import { server } from "@/test/msw-server";
import { renderWithProviders } from "@/test/render";
import { MockIntersectionObserver } from "@/test/setup-dom";
import { NotesList } from "./notes-list";

const titles = () => screen.queryAllByRole("listitem").map((item) => item.querySelector('[data-slot="card-title"]')?.textContent);

/** Serves pages of notes keyed by cursor: page 1 (no cursor) -> "p2" -> "p3". */
function servePages(pages: Record<string, ReturnType<typeof makePage>>) {
  const requested: (string | null)[] = [];
  server.use(
    http.get("*/api/v1/notes", ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor");
      requested.push(cursor);
      return HttpResponse.json(pages[cursor ?? "first"]);
    }),
  );
  return requested;
}

describe("NotesList", () => {
  it("shows a skeleton while the first page loads", () => {
    servePages({ first: makePage([]) });

    renderWithProviders(<NotesList pageSize={2} />);

    expect(screen.getByLabelText("Loading notes")).toBeInTheDocument();
  });

  it("shows the empty state when there are no notes", async () => {
    servePages({ first: makePage([]) });

    renderWithProviders(<NotesList pageSize={2} />);

    expect(await screen.findByText("No notes yet")).toBeInTheDocument();
  });

  it("renders notes and tells the user when the end is reached", async () => {
    servePages({ first: makePage([makeNote({ title: "A" }), makeNote({ title: "B" })]) });

    renderWithProviders(<NotesList pageSize={2} />);

    expect(await screen.findByText("You’ve reached the end.")).toBeInTheDocument();
    expect(titles()).toEqual(["A", "B"]);
  });

  it("loads the next page when the end of the list scrolls into view", async () => {
    const requested = servePages({
      first: makePage([makeNote({ title: "A" }), makeNote({ title: "B" })], "p2"),
      p2: makePage([makeNote({ title: "C" }), makeNote({ title: "D" })], "p3"),
      p3: makePage([makeNote({ title: "E" })]),
    });
    renderWithProviders(<NotesList pageSize={2} />);
    await screen.findByText("A");

    act(() => MockIntersectionObserver.instances.at(-1)?.trigger(true));
    await screen.findByText("D");
    act(() => MockIntersectionObserver.instances.at(-1)?.trigger(false));
    act(() => MockIntersectionObserver.instances.at(-1)?.trigger(true));

    expect(await screen.findByText("You’ve reached the end.")).toBeInTheDocument();
    expect(titles()).toEqual(["A", "B", "C", "D", "E"]);
    expect(requested).toEqual([null, "p2", "p3"]);
  });

  it("offers a Load more button as an accessible fallback", async () => {
    const user = userEvent.setup();
    servePages({
      first: makePage([makeNote({ title: "A" })], "p2"),
      p2: makePage([makeNote({ title: "B" })]),
    });
    renderWithProviders(<NotesList pageSize={1} />);

    await user.click(await screen.findByRole("button", { name: "Load more" }));

    expect(await screen.findByText("B")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  it("shows an error with a working retry button", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get("*/api/v1/notes", () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ type: "about:blank", title: "Unavailable", status: 503, detail: "Database is down." }, { status: 503 })
          : HttpResponse.json(makePage([makeNote({ title: "Recovered" })]));
      }),
    );
    renderWithProviders(<NotesList pageSize={2} />);

    expect(await screen.findByText("Could not load notes")).toBeInTheDocument();
    expect(screen.getByText("Database is down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(screen.getByText("Recovered")).toBeInTheDocument());
  });
});
