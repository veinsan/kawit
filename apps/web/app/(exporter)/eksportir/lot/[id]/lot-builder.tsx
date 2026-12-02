"use client";

import { useMemo, useState, useTransition } from "react";
import { DeleteButton } from "@/components/delete-button";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatKg, formatRupiah } from "@/lib/format";
import { addToLot, deleteDelivery, removeFromLot, type AddResult } from "../actions";
import type { DeliveryRow, LotSummary, Market } from "../data";

type Filter = "semua" | "siap" | "belum";

// About 700 deliveries per season: render a page at a time and let search find the rest.
const PAGE = 50;

/** Why lot_items_eu_guard refused this delivery, in the exporter's words. */
function refusalReason(row: DeliveryRow): string {
  if (!row.plotId) return "Setoran belum terhubung ke kebun.";
  if (!row.plot) return "Kebun tidak terlihat karena izin data petani tidak aktif.";
  if (row.verified) return "Petani belum memberi izin data aktif untuk eksportir ini.";
  return `${row.plot} berstatus ${row.status ?? "belum dicek"} dan belum lolos review.`;
}

function Eligibility({ row }: { row: DeliveryRow }) {
  return row.verified ? (
    <span className="text-small font-semibold text-primary">Siap lot Eropa</span>
  ) : (
    <span className="text-small text-muted">Hanya lot reguler</span>
  );
}

export function LotBuilder({
  lot,
  rows,
  regularLots,
}: {
  lot: { id: string; market: Market };
  rows: DeliveryRow[];
  regularLots: LotSummary[];
}) {
  const [filter, setFilter] = useState<Filter>("semua");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<AddResult | null>(null);
  const [moveResult, setMoveResult] = useState<AddResult | null>(null);
  const [target, setTarget] = useState(regularLots[0]?.id ?? "");
  const [pending, startTransition] = useTransition();

  const inLot = rows.filter((r) => r.lotId === lot.id);
  const available = useMemo(
    () =>
      rows
        .filter((r) => !r.lotId)
        .filter((r) => (filter === "siap" ? r.verified : filter === "belum" ? !r.verified : true))
        .filter((r) => {
          const q = query.trim().toLowerCase();
          return !q || [r.farmer, r.group, r.plot ?? ""].some((t) => t.toLowerCase().includes(q));
        }),
    [rows, filter, query],
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  const refused = (result?.refused ?? []).filter((r) => !moveResult?.added.includes(r.id));

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function add() {
    // A selected delivery may have been deleted since it was ticked.
    const ids = [...selected].filter((id) => byId.has(id));
    startTransition(async () => {
      setMoveResult(null);
      setResult(await addToLot(lot.id, ids));
      setSelected(new Set());
    });
  }

  function moveRefusedToRegular() {
    const ids = refused.map((r) => r.id);
    startTransition(async () => setMoveResult(await addToLot(target, ids)));
  }

  const grams = inLot.reduce((s, r) => s + r.grams, 0);

  return (
    <div className="grid grid-cols-12 gap-lg">
      <section className="col-span-12 flex flex-col gap-sm rounded-md border border-border bg-surface p-md xl:col-span-7">
        <div className="flex items-baseline justify-between gap-md">
          <h2 className="text-h2">Isi lot</h2>
          <span className="text-small text-muted tabular-nums">
            {inLot.length} setoran · {formatKg(grams)}
          </span>
        </div>
        {inLot.length === 0 ? (
          <p className="text-muted">Lot masih kosong.</p>
        ) : (
          <div className="max-h-[520px] overflow-y-auto">
            <table className="w-full text-left text-small">
              <thead className="sticky top-0 bg-surface text-muted">
                <tr>
                  <th className="py-xs font-medium">Petani</th>
                  <th className="py-xs font-medium">Kebun</th>
                  <th className="py-xs font-medium">Status</th>
                  <th className="py-xs text-right font-medium">Berat</th>
                  <th className="py-xs font-medium">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {inLot.map((r) => (
                  <tr key={r.id} className="border-t border-border">
                    <td className="py-xs">{r.farmer}</td>
                    <td className="py-xs">{r.plot ?? "–"}</td>
                    <td className="py-xs">{r.status ? <StatusBadge status={r.status} /> : "–"}</td>
                    <td className="py-xs text-right tabular-nums">{formatKg(r.grams)}</td>
                    <td className="py-xs text-right">
                      <form action={removeFromLot}>
                        <input type="hidden" name="item_id" value={r.itemId ?? ""} />
                        <button className="rounded-md px-sm py-xs font-semibold text-muted hover:bg-primary-soft">Keluarkan</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="col-span-12 flex flex-col gap-sm rounded-md border border-border bg-surface p-md xl:col-span-5">
        <h2 className="text-h2">Tambah setoran</h2>
        <div className="flex gap-xs" role="group" aria-label="Saring setoran">
          {(["semua", "siap", "belum"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setLimit(PAGE);
              }}
              className={`rounded-full border px-sm py-xs text-small font-semibold ${
                filter === f ? "border-primary bg-primary-soft text-primary" : "border-border text-ink"
              }`}
            >
              {f === "semua" ? "Semua" : f === "siap" ? "Siap lot Eropa" : "Belum lolos"}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-xs text-small font-medium">
          Cari petani, kelompok, atau kebun
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            className="min-h-[40px] rounded-md border border-border bg-surface px-sm font-normal"
          />
        </label>
        <p className="text-small text-muted tabular-nums" aria-live="polite">
          {available.length} setoran belum masuk lot
        </p>
        <div className="max-h-[360px] overflow-y-auto">
          <ul className="flex flex-col">
            {available.slice(0, limit).map((r) => (
              <li key={r.id} className="flex items-start gap-xs border-t border-border first:border-t-0">
                <label className="flex flex-1 cursor-pointer items-start gap-sm py-xs">
                  <input
                    type="checkbox"
                    checked={selected.has(r.id)}
                    onChange={() => toggle(r.id)}
                    className="mt-xs size-4 accent-primary"
                  />
                  <span className="flex flex-1 flex-col">
                    <span className="flex justify-between gap-sm">
                      <span className="font-medium">{r.farmer}</span>
                      <span className="tabular-nums">{formatKg(r.grams)}</span>
                    </span>
                    <span className="flex flex-wrap items-center justify-between gap-x-sm text-small text-muted">
                      <span>
                        {r.plot ?? "Tanpa kebun"} · {formatDate(r.deliveredOn)} · {formatRupiah(r.pricePerKg)}/kg
                      </span>
                      <Eligibility row={r} />
                    </span>
                  </span>
                </label>
                <DeleteButton
                  action={deleteDelivery}
                  id={r.id}
                  label="Hapus"
                  confirmText={`Hapus setoran ${r.farmer}, ${formatKg(r.grams)}, ${formatDate(r.deliveredOn)}?`}
                  className="mt-xs rounded-md px-sm py-xs text-small font-semibold text-muted hover:bg-primary-soft"
                />
              </li>
            ))}
          </ul>
          {available.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE)}
              className="mt-xs w-full rounded-md border border-border py-xs text-small font-semibold text-primary hover:bg-primary-soft"
            >
              Tampilkan {Math.min(PAGE, available.length - limit)} setoran lagi
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={add}
          disabled={pending || selected.size === 0}
          className="min-h-[44px] rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
        >
          {pending ? "Memproses..." : `Masukkan ${selected.size || ""} setoran ke lot ini`}
        </button>

        {result && (
          <div role="status" className="flex flex-col gap-sm rounded-md border border-border bg-background p-sm text-small">
            {result.added.length > 0 && <p className="font-semibold">{result.added.length} setoran masuk ke lot ini.</p>}
            {refused.length > 0 && (
              <>
                <p className="font-semibold">
                  {refused.length} setoran ditolak: {refused[0].message}
                </p>
                <ul className="flex list-disc flex-col gap-xs pl-md">
                  {refused.map((r) => {
                    const row = byId.get(r.id);
                    return (
                      <li key={r.id}>
                        {row ? `${row.farmer}, ${formatKg(row.grams)}: ${refusalReason(row)}` : r.message}
                      </li>
                    );
                  })}
                </ul>
                {lot.market === "eu" && regularLots.length > 0 && (
                  <div className="flex flex-wrap items-center gap-sm">
                    <label className="flex items-center gap-xs">
                      <span>Pindahkan ke</span>
                      <select value={target} onChange={(e) => setTarget(e.target.value)} className="min-h-[36px] rounded-md border border-border px-sm">
                        {regularLots.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.code}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={moveRefusedToRegular}
                      disabled={pending}
                      className="min-h-[36px] rounded-md border border-primary px-md font-semibold text-primary hover:bg-primary-soft"
                    >
                      Masukkan ke lot reguler
                    </button>
                  </div>
                )}
              </>
            )}
            {moveResult && moveResult.added.length > 0 && (
              <p className="font-semibold">{moveResult.added.length} setoran dipindahkan ke lot reguler.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
