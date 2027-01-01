"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** Counts the page, never the query or which report was opened. */
function pageOnly(event: BeforeSendEvent): BeforeSendEvent {
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: `${origin}${pathname.replace(/^\/signalements\/[^/]+/, "/signalements/[id]")}` };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={pageOnly} />;
}
