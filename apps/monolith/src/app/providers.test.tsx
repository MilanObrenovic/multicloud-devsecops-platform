import { useQueryClient } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getQueryClient } from "@/lib/query-client";
import { Providers } from "./providers";

function QueryClientProbe() {
  const queryClient = useQueryClient();
  return <p>{queryClient === getQueryClient() ? "shared client" : "other client"}</p>;
}

describe("Providers", () => {
  it("renders children with the shared browser query client", () => {
    render(
      <Providers>
        <QueryClientProbe />
      </Providers>,
    );

    expect(screen.getByText("shared client")).toBeInTheDocument();
  });

  it("reuses one query client in the browser so the cache survives re-renders", () => {
    expect(getQueryClient()).toBe(getQueryClient());
  });
});
