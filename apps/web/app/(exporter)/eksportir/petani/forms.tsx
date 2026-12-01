"use client";

import { useActionState } from "react";
import { createFarmer, createGroup, importCsv, type ImportResult } from "./actions";
import { DOC_LABEL } from "./labels";

const input = "min-h-[40px] rounded-md border border-border bg-surface px-sm";
const button =
  "min-h-[40px] rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60";
const label = "flex flex-col gap-xs text-small font-medium";

function Message({ state }: { state: { error?: string; ok?: string } | null }) {
  if (!state) return null;
  return (
    <p role={state.error ? "alert" : "status"} className="text-small font-semibold text-ink">
      {state.error ?? state.ok}
    </p>
  );
}

export function GroupForm() {
  const [state, action, pending] = useActionState(createGroup, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <h3 className="text-h2">Tambah kelompok</h3>
      <label className={label}>
        Nama kelompok
        <input name="name" required className={input} />
      </label>
      <div className="grid grid-cols-2 gap-sm">
        <label className={label}>
          Desa
          <input name="village" required className={input} />
        </label>
        <label className={label}>
          Kecamatan
          <input name="kecamatan" required className={input} />
        </label>
      </div>
      <button disabled={pending} className={button}>
        Simpan kelompok
      </button>
      <Message state={state} />
    </form>
  );
}

export function FarmerForm({ groups }: { groups: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createFarmer, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <h3 className="text-h2">Tambah petani</h3>
      <label className={label}>
        Nama petani
        <input name="name" required className={input} />
      </label>
      <label className={label}>
        Kelompok
        <select name="group_id" required className={input} defaultValue="">
          <option value="" disabled>
            Pilih kelompok
          </option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-sm">
        <label className={label}>
          Dokumen lahan
          <select name="doc_status" className={input} defaultValue="none">
            {Object.entries(DOC_LABEL).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Telepon
          <input name="phone" type="tel" placeholder="0812..." className={input} />
        </label>
      </div>
      <label className="flex items-center gap-sm text-small">
        <input type="checkbox" name="paper_consent" className="size-4" />
        Petani sudah menandatangani formulir izin data
      </label>
      <button disabled={pending || groups.length === 0} className={button}>
        Simpan petani
      </button>
      <Message state={state} />
    </form>
  );
}

function ImportSummary({ result }: { result: ImportResult }) {
  return (
    <div className="flex flex-col gap-sm" role="status">
      <p className="font-semibold">
        {result.accepted.length} baris diterima: {result.groups_created} kelompok, {result.farmers_created} petani,{" "}
        {result.plots_created} kebun baru. {result.rejected.length} baris ditolak.
      </p>
      {result.rejected.length > 0 && (
        <table className="w-full text-left text-small">
          <thead className="text-muted">
            <tr>
              <th className="py-xs pr-md font-medium">Baris</th>
              <th className="py-xs font-medium">Alasan ditolak</th>
            </tr>
          </thead>
          <tbody>
            {result.rejected.map((row) => (
              <tr key={row.line} className="border-t border-border">
                <td className="py-xs pr-md tabular-nums">{row.line}</td>
                <td className="py-xs">{row.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function ImportForm() {
  const [state, action, pending] = useActionState(importCsv, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <h2 className="text-h2">Impor dari CSV</h2>
      <p className="text-small text-muted">
        Satu baris untuk satu kebun, atau satu petani bila kolom kebun kosong. Kebun hanya diimpor untuk petani dengan
        izin_kertas = ya.{" "}
        <a href="/contoh-impor.csv" download className="font-semibold text-primary underline">
          Unduh contoh CSV
        </a>
      </p>
      <div className="flex flex-wrap items-center gap-sm">
        <input name="file" type="file" accept=".csv,text/csv" required className="text-small" />
        <button disabled={pending} className={button}>
          {pending ? "Mengimpor..." : "Impor"}
        </button>
      </div>
      {state?.error && (
        <p role="alert" className="text-small font-semibold text-ink">
          {state.error}
        </p>
      )}
      {state?.result && <ImportSummary result={state.result} />}
    </form>
  );
}
