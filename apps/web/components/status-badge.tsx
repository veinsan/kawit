import { KIcon } from "@/components/kubai/icon";

// The one source of status colors, labels, and icons (docs/DESIGN.md, Components).
// Status is always color + label + icon, never color alone.

export type PlotStatus = "HIJAU" | "KUNING" | "MERAH" | "BIRU";

// Kubai line icons: check, eye, alert, tree.
const ICON = { HIJAU: "status-hijau", KUNING: "status-kuning", MERAH: "status-merah", BIRU: "status-biru" } as const;

// Full class names so Tailwind finds them at build time.
export const STATUS_STYLES: Record<PlotStatus, { text: string; soft: string; border: string }> = {
  HIJAU: { text: "text-status-hijau", soft: "bg-status-hijau-soft", border: "border-status-hijau" },
  KUNING: { text: "text-status-kuning", soft: "bg-status-kuning-soft", border: "border-status-kuning" },
  MERAH: { text: "text-status-merah", soft: "bg-status-merah-soft", border: "border-status-merah" },
  BIRU: { text: "text-status-biru", soft: "bg-status-biru-soft", border: "border-status-biru" },
};

export function StatusIcon({ status, size = 16 }: { status: PlotStatus; size?: number }) {
  return <KIcon name={ICON[status]} size={size} />;
}

export function StatusBadge({ status }: { status: PlotStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      // BoardUI chip geometry (components/base/badges/chip.tsx) in the status tones.
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 whitespace-nowrap text-caption-1-semibold ${style.soft} ${style.text}`}
    >
      <StatusIcon status={status} size={14} />
      {status}
    </span>
  );
}
