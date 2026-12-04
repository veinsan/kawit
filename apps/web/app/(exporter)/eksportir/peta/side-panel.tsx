"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckFacts } from "@/components/check-facts";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatHa, formatKg } from "@/lib/format";
import { REASON_TEXT } from "@/lib/reasons";
import { DOC_LABEL } from "../petani/labels";
import { plotPanel, type PlotPanel } from "./data";
import { buttonClass } from "@/lib/ui";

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
      className="absolute inset-y-2 right-2 z-20 flex w-panel max-w-[calc(100%-16px)] flex-col gap-4 overflow-y-auto rounded-3xl glass-strong p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-title-1-semibold">{panel?.label ?? "Memuat kebun..."}</h2>
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label="Tutup panel"
          className="min-h-[36px] rounded-3xl px-2 font-semibold text-text-secondary hover:bg-accent-50 hover:text-text-primary"
        >
          Tutup
        </button>
      </div>

      {panel === null && <p className="text-text-secondary">Kebun ini tidak bisa dibuka. Mungkin izin petani sudah dicabut.</p>}

      {panel && (
        <>
          <section className="flex flex-col gap-2">
            {latest ? <StatusBadge status={latest.status} /> : <span className="text-text-secondary">Belum dicek</span>}
            {latest && (
              <ul className="flex list-disc flex-col gap-1 pl-4 text-body-2-regular">
                {latest.reasonCodes.map((code) => (
                  <li key={code}>{REASON_TEXT[code] ?? code}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-1">
            <h3 className="text-title-3-semibold">Petani</h3>
            <p>
              {panel.farmer.name}
              {panel.farmer.isDemo && <span className="ml-2 text-body-2-regular text-text-secondary">Data contoh</span>}
            </p>
            <p className="text-body-2-regular text-text-secondary">
              {panel.farmer.group}, {panel.farmer.village}, {panel.farmer.kecamatan}
            </p>
            <p className="text-body-2-regular">Dokumen lahan: {DOC_LABEL[panel.farmer.docStatus]}</p>
          </section>

          {latest && (
            <section className="flex flex-col gap-1">
              <h3 className="text-title-3-semibold">Hasil cek terakhir</h3>
              <CheckFacts check={latest} />
              <p className="text-body-2-regular text-text-secondary">
                Luas dinyatakan {formatHa(panel.declaredAreaHa)}, {panel.isPolygon ? "poligon" : "titik"}. Setoran musim
                ini {formatKg(panel.deliveredGrams)}.
              </p>
            </section>
          )}

          <section className="flex flex-col gap-1">
            <h3 className="text-title-3-semibold">Riwayat cek</h3>
            <ol className="flex flex-col gap-1 text-body-2-regular">
              {panel.checks.map((check) => (
                <li key={check.id} className="flex items-center justify-between gap-2">
                  <span className="tabular-nums text-text-secondary">{formatDate(check.computedAt)}</span>
                  <StatusBadge status={check.status} />
                </li>
              ))}
            </ol>
          </section>

          <div className="mt-auto flex flex-col gap-2">
            {latest && latest.status !== "HIJAU" && (
              <Link
                href={`/eksportir/review/${panel.id}`}
                className={buttonClass("primary", "medium", "text-center")}
              >
                Buka review
              </Link>
            )}
            <Link
              href={`/eksportir/kebun/${panel.id}`}
              className={buttonClass("secondary", "medium", "text-center")}
            >
              Ubah kebun
            </Link>
            <p className="text-body-2-regular text-text-secondary">Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR ada di tangan operator UE.</p>
          </div>
        </>
      )}
    </aside>
  );
}
