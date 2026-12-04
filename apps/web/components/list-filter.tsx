import Link from "next/link";
import { STATUS_STYLES, StatusIcon, type PlotStatus, STATUS_LABEL } from "@/components/status-badge";
import { STATUSES, type ListQuery } from "@/lib/list-query";
import { buttonClass, fieldClass } from "@/lib/ui";
import { cx } from "@/utils/cx";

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
  const chip = "inline-flex min-h-[36px] items-center gap-1 rounded-full px-4 text-body-2-semibold transition-colors duration-150";
  const statuses = STATUSES.filter((s) => counts[s] !== undefined);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <nav aria-label="Saring status" className="flex flex-wrap gap-1">
        <Link
          href={href(path, null, query.q)}
          aria-current={query.status === null ? "true" : undefined}
          className={`${chip} ${query.status === null ? "bg-accent-700 text-text-white" : "bg-background-primary-default/70 text-text-secondary hover:bg-background-primary-default hover:text-text-primary"}`}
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
              className={`${chip} ${style.text} ${active ? `${style.soft} shadow-[inset_0_0_0_1.5px_currentColor]` : "bg-background-primary-default/70 hover:bg-background-primary-default"}`}
            >
              <StatusIcon status={s} size={14} />
              {STATUS_LABEL[s]} <span className="tabular-nums opacity-80">{(counts[s] ?? 0).toLocaleString("id-ID")}</span>
            </Link>
          );
        })}
      </nav>
      <form action={path} method="get" role="search" className="flex items-center gap-1">
        {query.status && <input type="hidden" name="status" value={query.status} />}
        <label className="sr-only" htmlFor="list-q">
          Cari
        </label>
        <input id="list-q" name="q" type="search" defaultValue={query.q} placeholder={placeholder} className={cx(fieldClass, "w-[240px]")} />
        <button className={buttonClass("secondary", "medium")}>Cari</button>
      </form>
    </div>
  );
}
