import {
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiLeafLine,
  RiSearchLine,
  type RemixiconComponentType,
} from "@remixicon/react";

// The one source of status colors, labels, and icons (docs/DESIGN.md, Components).
// Status is always color + label + icon, never color alone.

export type PlotStatus = "HIJAU" | "KUNING" | "MERAH" | "BIRU";

// Natural, uniform-stroke line icons from Remix Icon (check, inspect, rejected, shade-leaf).
const ICON: Record<PlotStatus, RemixiconComponentType> = {
  HIJAU: RiCheckboxCircleLine,
  KUNING: RiSearchLine,
  MERAH: RiCloseCircleLine,
  BIRU: RiLeafLine,
};

// What a person reads. The codes stay HIJAU, KUNING, MERAH, BIRU in the engine, the database, and the docs;
// the screen says what the status means, because a color name alone told users nothing.
export const STATUS_LABEL: Record<PlotStatus, string> = {
  HIJAU: "Lolos cek",
  KUNING: "Perlu bukti",
  MERAH: "Berisiko",
  BIRU: "Kawasan hutan",
};

// Full class names so Tailwind finds them at build time.
export const STATUS_STYLES: Record<PlotStatus, { text: string; soft: string; border: string }> = {
  HIJAU: { text: "text-status-hijau", soft: "bg-status-hijau-soft", border: "border-status-hijau" },
  KUNING: { text: "text-status-kuning", soft: "bg-status-kuning-soft", border: "border-status-kuning" },
  MERAH: { text: "text-status-merah", soft: "bg-status-merah-soft", border: "border-status-merah" },
  BIRU: { text: "text-status-biru", soft: "bg-status-biru-soft", border: "border-status-biru" },
};

export function StatusIcon({ status, size = 16 }: { status: PlotStatus; size?: number }) {
  const Icon = ICON[status];
  return <Icon size={size} className="shrink-0" aria-hidden="true" />;
}

export function StatusBadge({ status }: { status: PlotStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      // BoardUI chip geometry (components/base/badges/chip.tsx) in the status tones.
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 whitespace-nowrap text-caption-1-semibold ${style.soft} ${style.text}`}
    >
      <StatusIcon status={status} size={14} />
      {STATUS_LABEL[status]}
    </span>
  );
}
