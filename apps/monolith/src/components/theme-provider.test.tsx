import { render, screen } from "@testing-library/react";
import { useTheme } from "next-themes";
import { describe, expect, it } from "vitest";
import { ThemeProvider } from "./theme-provider";

function ThemeProbe() {
  const { theme } = useTheme();
  return <p>theme: {theme}</p>;
}

describe("ThemeProvider", () => {
  it("provides the theme to its children", () => {
    render(
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByText("theme: system")).toBeInTheDocument();
  });
});
