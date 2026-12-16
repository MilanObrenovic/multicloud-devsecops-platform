"use client";

import { useCallback, useState } from "react";

/**
 * Tracks whether an element is in (or near) the viewport.
 * Returns a callback ref to attach to the element and the current visibility.
 */
export function useInView<T extends Element>(rootMargin = "200px") {
  const [inView, setInView] = useState(false);

  const ref = useCallback(
    (element: T | null) => {
      if (!element) return;
      const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
      observer.observe(element);
      return () => observer.disconnect();
    },
    [rootMargin],
  );

  return { ref, inView };
}
