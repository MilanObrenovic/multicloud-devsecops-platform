import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocalTime } from "./local-time";

const iso = "2026-12-16T00:20:52.677Z";

describe("LocalTime", () => {
  it("renders a fixed UTC format on the server, independent of the server's time zone", () => {
    const html = renderToString(<LocalTime iso={iso} />);

    expect(html).toContain("2026-12-16 00:20 UTC");
    expect(html).toContain(`dateTime="${iso}"`);
  });

  it("renders the viewer's local format after hydration", () => {
    render(<LocalTime iso={iso} />);

    const time = screen.getByText(new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }));
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", iso);
    expect(time).not.toHaveTextContent("UTC");
  });
});
