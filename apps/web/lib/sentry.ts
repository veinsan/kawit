import type { BrowserOptions } from "@sentry/nextjs";

// Sentry may never receive farmer names, phone numbers, or coordinates (CLAUDE.md), so it
// collects nothing beyond the error itself: no user info, cookies, headers, bodies, query
// strings, database query data, or local variables of stack frames.
export const SENTRY_OPTIONS: Pick<BrowserOptions, "tracesSampleRate" | "dataCollection"> = {
  tracesSampleRate: 0.1,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
};
