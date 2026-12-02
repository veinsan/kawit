"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Source = { table: string; filter?: string; notice?: string };

// Re-renders the page when a watched row changes, so new evidence or a new request shows
// without a reload. Realtime only delivers rows the signed-in user may select (RLS).
export function LiveRefresh({ channel, sources, notice }: { channel: string; sources: Source[]; notice: string }) {
  const router = useRouter();
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const subscription = supabase.channel(channel);
    for (const { table, filter, notice: sourceNotice } of sources) {
      subscription.on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, () => {
        setShown(sourceNotice ?? notice);
        router.refresh();
      });
    }
    // Join with the user's token, not the anon key: RLS hides every row from anon.
    let stopped = false;
    supabase.auth.getSession().then(({ data }) => {
      if (stopped) return;
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
      subscription.subscribe();
    });
    return () => {
      stopped = true;
      supabase.removeChannel(subscription);
    };
    // One subscription per channel name; the sources of a channel do not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel]);

  return (
    <p aria-live="polite" className={shown ? "rounded-md bg-primary-soft px-md py-sm font-semibold text-primary" : "sr-only"}>
      {shown ?? ""}
    </p>
  );
}
