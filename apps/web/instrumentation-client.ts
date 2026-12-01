import * as Sentry from "@sentry/nextjs";
import { SENTRY_OPTIONS } from "@/lib/sentry";

// Browser error monitoring. A Sentry DSN is public by design; it only allows sending events.
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, ...SENTRY_OPTIONS });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
