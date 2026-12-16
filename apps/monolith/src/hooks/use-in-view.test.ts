import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MockIntersectionObserver } from "@/test/setup-dom";
import { useInView } from "./use-in-view";

describe("useInView", () => {
  it("is false until the element intersects, then tracks visibility", () => {
    const { result } = renderHook(() => useInView<HTMLDivElement>());
    expect(result.current.inView).toBe(false);

    act(() => {
      result.current.ref(document.createElement("div"));
    });
    const observer = MockIntersectionObserver.instances.at(-1)!;

    act(() => observer.trigger(true));
    expect(result.current.inView).toBe(true);

    act(() => observer.trigger(false));
    expect(result.current.inView).toBe(false);
  });

  it("observes the attached element and disconnects on cleanup", () => {
    const { result } = renderHook(() => useInView<HTMLDivElement>());
    const element = document.createElement("div");

    let cleanup: (() => void) | undefined;
    act(() => {
      cleanup = result.current.ref(element) as (() => void) | undefined;
    });
    const observer = MockIntersectionObserver.instances.at(-1)!;
    expect(observer.elements.has(element)).toBe(true);

    cleanup?.();
    expect(observer.elements.size).toBe(0);
  });

  it("ignores a null element", () => {
    const { result } = renderHook(() => useInView<HTMLDivElement>());
    const before = MockIntersectionObserver.instances.length;

    act(() => {
      result.current.ref(null);
    });

    expect(MockIntersectionObserver.instances).toHaveLength(before);
  });
});
