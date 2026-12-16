import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./msw-server";

// Any request without a handler fails the test, so no test silently hits the network.
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
  // Node's fetch cannot resolve relative URLs; resolve them against the jsdom origin
  // (after MSW has patched fetch, so requests still reach the mock handlers).
  const mockedFetch = globalThis.fetch;
  globalThis.fetch = (input, init) =>
    mockedFetch(typeof input === "string" && input.startsWith("/") ? new URL(input, window.location.origin) : input, init);
});
afterEach(() => {
  server.resetHandlers();
  cleanup();
});
afterAll(() => server.close());

// jsdom does not implement these browser APIs used by UI components.
class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  readonly elements = new Set<Element>();
  constructor(readonly callback: IntersectionObserverCallback) {
    MockIntersectionObserver.instances.push(this);
  }
  observe = (element: Element) => this.elements.add(element);
  unobserve = (element: Element) => this.elements.delete(element);
  disconnect = () => this.elements.clear();
  takeRecords = () => [];
  /** Test helper: report every observed element as (not) intersecting. */
  trigger(isIntersecting: boolean) {
    const entries = [...this.elements].map((target) => ({ isIntersecting, target }) as IntersectionObserverEntry);
    this.callback(entries, this as unknown as IntersectionObserver);
  }
}
globalThis.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;
export { MockIntersectionObserver };

window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
})) as typeof window.matchMedia;
