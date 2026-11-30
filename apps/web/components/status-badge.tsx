import type { ReactElement, ReactNode } from "react";

// The one source of status colors, labels, and icons (docs/DESIGN.md, Components).
// Status is always color + label + icon, never color alone.

export type PlotStatus = "HIJAU" | "KUNING" | "MERAH" | "BIRU";

type IconProps = { size: number };

function Svg({ size, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

const ICONS: Record<PlotStatus, (props: IconProps) => ReactElement> = {
  HIJAU: ({ size }) => (
    <Svg size={size}>
      <path d="M20 6 9 17l-5-5" />
    </Svg>
  ),
  KUNING: ({ size }) => (
    <Svg size={size}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  ),
  MERAH: ({ size }) => (
    <Svg size={size}>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </Svg>
  ),
  BIRU: ({ size }) => (
    <Svg size={size}>
      <path d="M12 2 5 12h4l-3 5h12l-3-5h4Z" />
      <path d="M12 17v5" />
    </Svg>
  ),
};

// Full class names so Tailwind finds them at build time.
export const STATUS_STYLES: Record<PlotStatus, { text: string; soft: string; border: string }> = {
  HIJAU: { text: "text-status-hijau", soft: "bg-status-hijau-soft", border: "border-status-hijau" },
  KUNING: { text: "text-status-kuning", soft: "bg-status-kuning-soft", border: "border-status-kuning" },
  MERAH: { text: "text-status-merah", soft: "bg-status-merah-soft", border: "border-status-merah" },
  BIRU: { text: "text-status-biru", soft: "bg-status-biru-soft", border: "border-status-biru" },
};

export function StatusIcon({ status, size = 16 }: { status: PlotStatus; size?: number }) {
  const Icon = ICONS[status];
  return <Icon size={size} />;
}

export function StatusBadge({ status }: { status: PlotStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-xs rounded-full px-sm py-xs text-small font-semibold ${style.soft} ${style.text}`}
    >
      <StatusIcon status={status} size={14} />
      {status}
    </span>
  );
}
