import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NotesSkeleton } from "./notes-skeleton";

describe("NotesSkeleton", () => {
  it("announces loading to assistive technology", () => {
    render(<NotesSkeleton />);

    expect(screen.getByLabelText("Loading notes")).toHaveAttribute("aria-busy", "true");
  });

  it("renders the requested number of placeholders", () => {
    render(<NotesSkeleton count={5} />);

    expect(screen.getByLabelText("Loading notes").children).toHaveLength(5);
  });
});
