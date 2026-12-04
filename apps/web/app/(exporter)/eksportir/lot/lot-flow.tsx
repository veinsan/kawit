"use client";

import { ResponsiveContainer, Sankey, type SankeyLinkProps, type SankeyNodeProps, Tooltip } from "recharts";
import type { FlowKind, FlowLink, FlowNode } from "@/lib/lot-flow";

// Theme tokens only. Status colors stay out: "belum lolos" covers KUNING, MERAH, and BIRU plots,
// and red must always mean MERAH (docs/DESIGN.md), so blocked flows use the muted tone.
const NODE_COLOR: Record<FlowKind, string> = {
  group: "var(--color-ink)",
  verified: "var(--color-primary)",
  blocked: "var(--color-muted)",
  eu: "var(--color-primary)",
  reguler: "var(--color-muted)",
  none: "var(--color-border)",
};

const kg = (value: number) => `${value.toLocaleString("id-ID", { maximumFractionDigits: 0 })} kg`;

export function LotFlow({ nodes, links }: { nodes: FlowNode[]; links: FlowLink[] }) {
  if (links.length === 0) return <p className="text-body-2-regular text-text-secondary">Belum ada setoran.</p>;

  function Node({ x, y, width, height, index }: SankeyNodeProps) {
    const node = nodes[index];
    const last = node.kind === "eu" || node.kind === "reguler" || node.kind === "none";
    return (
      <g>
        <rect x={x} y={y} width={width} height={Math.max(height, 2)} rx={3} style={{ fill: NODE_COLOR[node.kind] }} />
        <text
          x={last ? x - 8 : x + width + 8}
          y={y + height / 2}
          textAnchor={last ? "end" : "start"}
          dominantBaseline="middle"
          className="text-body-2-regular"
          // A surface-colored halo keeps the label readable where it crosses a flow.
          style={{ fill: "var(--color-ink)", stroke: "var(--color-surface)", strokeWidth: 4, paintOrder: "stroke" }}
        >
          {node.name} ({kg(node.kg)})
        </text>
      </g>
    );
  }

  function Link({ sourceX, targetX, sourceY, targetY, sourceControlX, targetControlX, linkWidth, index }: SankeyLinkProps) {
    const blocked = links[index].blocked;
    return (
      <path
        d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
        fill="none"
        strokeWidth={Math.max(linkWidth, 1)}
        style={{ stroke: blocked ? "var(--color-muted)" : "var(--color-primary)", strokeOpacity: blocked ? 0.35 : 0.3 }}
      />
    );
  }

  return (
    <figure className="flex flex-col gap-2">
      {/* On a phone the diagram scrolls inside its card; its labels no longer push the whole page sideways. */}
      <div className="w-full overflow-x-auto [-webkit-overflow-scrolling:touch]">
      <div className="h-[420px] min-w-[680px]">
        <ResponsiveContainer>
          <Sankey
            data={{ nodes: nodes.map((n) => ({ name: n.name })), links }}
            node={Node}
            link={Link}
            nodePadding={18}
            nodeWidth={12}
            sort={false}
            margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Tooltip formatter={(value) => kg(Number(value))} />
          </Sankey>
        </ResponsiveContainer>
      </div>
      </div>
      <figcaption className="flex flex-wrap gap-4 text-body-2-regular text-text-secondary">
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="h-1 w-6 rounded-full bg-accent-700 opacity-60" /> Dari kebun terverifikasi
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="h-1 w-6 rounded-full bg-muted opacity-70" /> Tertahan, belum boleh masuk lot Eropa
        </span>
      </figcaption>
    </figure>
  );
}
