import { cx } from "@/utils/cx";

// Placeholders shaped like the content they stand for, so a loading page already reads as the page.
// The pulse is the one looping motion allowed: something is in fact on its way.

export function Bone({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx("block animate-pulse rounded-lg bg-neutral-200/80 motion-reduce:animate-none", className)} />;
}

export type LoadingKind = "map" | "list" | "stats" | "card" | "table" | "lines";

function Shape({ kind }: { kind: LoadingKind }) {
  switch (kind) {
    case "lines":
      // Inside a card that is already drawn, such as the AI summary.
      return (
        <div className="flex flex-col gap-2 py-1">
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-11/12" />
          <Bone className="h-4 w-3/4" />
        </div>
      );
    case "map":
      return (
        <div className="card flex flex-col gap-3 p-5">
          <Bone className="h-5 w-32" />
          <Bone className="h-[360px] w-full rounded-2xl" />
          <div className="flex gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Bone key={i} className="h-6 w-20" />
            ))}
          </div>
        </div>
      );
    case "stats":
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card flex flex-col gap-2 p-5">
              <Bone className="h-4 w-24" />
              <Bone className="h-8 w-20" />
              <Bone className="h-4 w-32" />
            </div>
          ))}
        </div>
      );
    case "table":
      return (
        <div className="card flex flex-col gap-3 p-5">
          <Bone className="h-5 w-40" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="grid grid-cols-[2fr_1fr_1fr] gap-4">
              <Bone className="h-4" />
              <Bone className="h-4" />
              <Bone className="h-4" />
            </div>
          ))}
        </div>
      );
    case "list":
      return (
        <div className="card flex flex-col gap-4 p-5">
          <Bone className="h-5 w-36" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Bone className="size-10 shrink-0 rounded-xl" />
              <span className="flex flex-1 flex-col gap-1.5">
                <Bone className="h-4 w-2/3" />
                <Bone className="h-3 w-1/3" />
              </span>
              <Bone className="h-6 w-16" />
            </div>
          ))}
        </div>
      );
    default:
      return (
        <div className="card flex flex-col gap-3 p-5">
          <Bone className="h-5 w-40" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-5/6" />
          <Bone className="h-4 w-2/3" />
        </div>
      );
  }
}

/** A Suspense fallback: the shape of what is coming, and the words for screen readers. */
export function Loading({ label, kind = "card" }: { label: string; kind?: LoadingKind }) {
  return (
    <div role="status" aria-label={label}>
      <Shape kind={kind} />
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** A whole page while its server render starts: title, a line about what is being prepared, and its blocks. */
export function PageLoading({ title, note, kinds }: { title: string; note: string; kinds: LoadingKind[] }) {
  return (
    <section role="status" aria-label={`${title}: ${note}`} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Bone className="h-8 w-48" />
        <p className="text-body-2-regular text-text-secondary">{note}</p>
      </div>
      {kinds.map((kind, i) => (
        <Shape key={i} kind={kind} />
      ))}
    </section>
  );
}
