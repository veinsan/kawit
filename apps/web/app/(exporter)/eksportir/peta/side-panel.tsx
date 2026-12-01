"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckFacts } from "@/components/check-facts";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatHa, formatKg } from "@/lib/format";
import { REASON_TEXT } from "@/lib/reasons";
import { DOC_LABEL } from "../petani/labels";
import { plotPanel, type PlotPanel } from "./data";

export function PlotSidePanel({ plotId, onClose }: { plotId: string; onClose: () => void }) {
  const [loaded, setLoaded] = useState<{ id: string; panel: PlotPanel | null } | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let current = true;
    plotPanel(plotId).then((panel) => current && setLoaded({ id: plotId, panel }));
    closeButton.current?.focus();
    return () => {
      current = false;
    };
  }, [plotId]);

  const panel = loaded?.id === plotId ? loaded.panel : undefined;
  const latest = panel?.checks[0];

  return (
    <aside
      aria-label="Detail kebun"
      className="absolute inset-y-0 right-0 z-20 flex w-panel max-w-full flex-col gap-md overflow-y-auto border-l border-border bg-surface p-md shadow-overlay"
    >
      <div className="flex items-start justify-between gap-sm">
        <h2 className="text-h1">{panel?.label ?? "Memuat kebun..."}</h2>
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label="Tutup panel"
          className="min-h-[36px] rounded-md px-sm font-semibold text-muted hover:bg-primary-soft hover:text-ink"
        >
          Tutup
        </button>
      </div>

      {panel === null && <p className="text-muted">Kebun ini tidak bisa dibuka. Mungkin izin petani sudah dicabut.</p>}

      {panel && (
        <>
          <section className="flex flex-col gap-sm">
            {latest ? <StatusBadge status={latest.status} /> : <span className="text-muted">Belum dicek</span>}
            {latest && (
              <ul className="flex list-disc flex-col gap-xs pl-md text-small">
                {latest.reasonCodes.map((code) => (
                  <li key={code}>{REASON_TEXT[code] ?? code}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-xs">
            <h3 className="text-h2">Petani</h3>
            <p>
              {panel.farmer.name}
              {panel.farmer.isDemo && <span className="ml-sm text-small text-muted">Data contoh</span>}
            </p>
            <p className="text-small text-muted">
              {panel.farmer.group} · {panel.farmer.village}, {panel.farmer.kecamatan}
            </p>
            <p className="text-small">Dokumen lahan: {DOC_LABEL[panel.farmer.docStatus]}</p>
          </section>

          {latest && (
            <section className="flex flex-col gap-xs">
              <h3 className="text-h2">Hasil cek terakhir</h3>
              <CheckFacts check={latest} />
              <p className="text-small text-muted">
                Luas dinyatakan {formatHa(panel.declaredAreaHa)}, {panel.isPolygon ? "poligon" : "titik"}. Setoran musim
                ini {formatKg(panel.deliveredGrams)}.
              </p>
            </section>
          )}

          <section className="flex flex-col gap-xs">
            <h3 className="text-h2">Riwayat cek</h3>
            <ol className="flex flex-col gap-xs text-small">
              {panel.checks.map((check) => (
                <li key={check.id} className="flex items-center justify-between gap-sm">
                  <span className="tabular-nums text-muted">{formatDate(check.computedAt)}</span>
                  <StatusBadge status={check.status} />
                </li>
              ))}
            </ol>
          </section>

          <div className="mt-auto flex flex-col gap-sm">
            {latest && latest.status !== "HIJAU" && (
              <Link
                href={`/eksportir/review/${panel.id}`}
                className="min-h-[40px] rounded-md bg-primary px-md py-sm text-center font-semibold text-on-primary hover:bg-primary-hover"
              >
                Buka review
              </Link>
            )}
            <Link
              href={`/eksportir/kebun/${panel.id}`}
              className="min-h-[40px] rounded-md border border-primary px-md py-sm text-center font-semibold text-primary hover:bg-primary-soft"
            >
              Ubah kebun
            </Link>
            <p className="text-small text-muted">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
          </div>
        </>
      )}
    </aside>
  );
}
