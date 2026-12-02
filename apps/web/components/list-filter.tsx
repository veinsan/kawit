import Link from "next/link";
import { STATUS_STYLES, StatusIcon, type PlotStatus } from "@/components/status-badge";
import { STATUSES, type ListQuery } from "@/lib/list-query";

function href(path: string, status: PlotStatus | null, q: string): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  const s = params.toString();
  return s ? `${path}?${s}` : path;
}

// Status chips and a search box. Plain links and a GET form, so it works without client JS.
export function ListFilter({
  path,
  query,
  counts,
  total,
  placeholder,
}: {
  path: string;
  query: ListQuery;
  counts: Partial<Record<PlotStatus, number>>;
  total: number;
  placeholder: string;
}) {
  const chip = "inline-flex min-h-[36px] items-center gap-xs rounded-full px-md text-small font-semibold transition-colors duration-150";
  const statuses = STATUSES.filter((s) => counts[s] !== undefined);
  return (
    <div className="flex flex-wrap items-center justify-between gap-sm">
      <nav aria-label="Saring status" className="flex flex-wrap gap-xs">
        <Link
          href={href(path, null, query.q)}
          aria-current={query.status === null ? "true" : undefined}
          className={`${chip} ${query.status === null ? "bg-primary text-on-primary" : "bg-surface/70 text-muted hover:bg-surface hover:text-ink"}`}
        >
          Semua <span className="tabular-nums opacity-80">{total.toLocaleString("id-ID")}</span>
        </Link>
        {statuses.map((s) => {
          const style = STATUS_STYLES[s];
          const active = query.status === s;
          return (
            <Link
              key={s}
              href={href(path, active ? null : s, query.q)}
              aria-current={active ? "true" : undefined}
              className={`${chip} ${style.text} ${active ? `${style.soft} shadow-[inset_0_0_0_1.5px_currentColor]` : "bg-surface/70 hover:bg-surface"}`}
            >
              <StatusIcon status={s} size={14} />
              {s} <span className="tabular-nums opacity-80">{(counts[s] ?? 0).toLocaleString("id-ID")}</span>
            </Link>
          );
        })}
      </nav>
      <form action={path} method="get" role="search" className="flex items-center gap-xs">
        {query.status && <input type="hidden" name="status" value={query.status} />}
        <label className="sr-only" htmlFor="list-q">
          Cari
        </label>
        <input id="list-q" name="q" type="search" defaultValue={query.q} placeholder={placeholder} className="field w-[240px] text-small" />
        <button className="btn btn-secondary [--btn-h:40px]">Cari</button>
      </form>
    </div>
  );
}
