import * as Sentry from "@sentry/nextjs";
import { SENTRY_OPTIONS } from "@/lib/sentry";

// Server and edge error monitoring. Off unless SENTRY_DSN is set (hosted project only).
// Collection limits are in lib/sentry.ts.
export function register() {
  if (!process.env.SENTRY_DSN) return;
  Sentry.init({ dsn: process.env.SENTRY_DSN, ...SENTRY_OPTIONS });
}

export const onRequestError = Sentry.captureRequestError;
