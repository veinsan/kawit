import { STATUS_STYLES, type PlotStatus } from "@/components/status-badge";
import { thumbStyle, type Bounds } from "@/lib/plot-thumb";
import { cx } from "@/utils/cx";

// The ground around a plot from the 2024 imagery, with a ring in its status color at the centre.
export function PlotThumb({
  imagery,
  position,
  status,
  size = 40,
}: {
  imagery: { url: string; bounds: Bounds } | null;
  position: [number, number] | undefined;
  status: PlotStatus | null | undefined;
  size?: number;
}) {
  const cut = imagery && position ? thumbStyle(position[0], position[1], imagery.bounds, size, 400) : null;
  return (
    <span
      aria-hidden="true"
      className="relative block shrink-0 overflow-hidden rounded-xl border border-separator-border bg-neutral-200"
      style={{ width: size, height: size, ...(cut && imagery ? { backgroundImage: `url("${imagery.url}")`, ...cut } : {}) }}
    >
      {cut && status && (
        <span className={cx("absolute inset-[30%] rounded-full border-2 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]", STATUS_STYLES[status].border)} />
      )}
    </span>
  );
}
