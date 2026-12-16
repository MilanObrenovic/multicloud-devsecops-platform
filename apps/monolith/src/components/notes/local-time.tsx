"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Renders a timestamp in the viewer's locale and time zone.
 *
 * The server cannot know the viewer's time zone, so server rendering and hydration
 * use a fixed UTC format, and the local format is applied right after hydration.
 * This avoids hydration mismatches and never shows the server's local time.
 */
export function LocalTime({ iso }: { iso: string }) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const date = new Date(iso);
  const text = hydrated
    ? date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : `${iso.slice(0, 16).replace("T", " ")} UTC`;

  return <time dateTime={iso}>{text}</time>;
}
