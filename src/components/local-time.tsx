"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** Reads something only the browser knows. The first render uses the server's guess. */
function useBrowserValue(browser: () => string, server: () => string) {
  return useSyncExternalStore(never, browser, server);
}

const localDay = () => new Intl.DateTimeFormat("en-CA").format(new Date());
const utcDay = () => new Date().toISOString().slice(0, 10);

/** Today where the user is, as YYYY-MM-DD. */
export const useToday = () => useBrowserValue(localDay, utcDay);

const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const utcZone = () => "UTC";

export function LocalTime({ date, timeStyle }: { date: Date; timeStyle?: "short" }) {
  const timeZone = useBrowserValue(localZone, utcZone);
  return (
    <time dateTime={date.toISOString()}>
      {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle, timeZone }).format(date)}
    </time>
  );
}
