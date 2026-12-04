"use client";

import { useActionState, useState } from "react";
import { createFarmer, createGroup, importCsv, type ImportResult } from "./actions";
import { DOC_LABEL } from "./labels";
import { buttonClass, fieldClass } from "@/lib/ui";

const input = fieldClass;
const button = buttonClass("primary");
const label = "flex flex-col gap-1 text-body-2-medium";

function Message({ state }: { state: { error?: string; ok?: string } | null }) {
  if (!state) return null;
  return (
    <p role={state.error ? "alert" : "status"} className="text-body-2-semibold text-text-primary">
      {state.error ?? state.ok}
    </p>
  );
}

export function GroupForm() {
  const [state, action, pending] = useActionState(createGroup, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label className={label}>
        Nama kelompok
        <input name="name" required className={input} />
      </label>
      <div className="grid grid-cols-2 gap-2">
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
    <form action={action} className="flex flex-col gap-2">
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
      <div className="grid grid-cols-2 gap-2">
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
      <label className="flex items-center gap-2 text-body-2-regular">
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
    <div className="flex flex-col gap-2" role="status">
      <p className="font-semibold">
        {result.accepted.length} baris diterima: {result.groups_created} kelompok, {result.farmers_created} petani,{" "}
        {result.plots_created} kebun baru. {result.rejected.length} baris ditolak.
      </p>
      {result.rejected.length > 0 && (
        <table className="bui-table bui-table-sm">
          <thead className="text-text-secondary">
            <tr>
              <th className="py-1 pr-4 font-medium">Baris</th>
              <th className="py-1 font-medium">Alasan ditolak</th>
            </tr>
          </thead>
          <tbody>
            {result.rejected.map((row) => (
              <tr key={row.line}>
                <td className="py-1 pr-4 tabular-nums">{row.line}</td>
                <td className="py-1">{row.reason}</td>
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
  const [fileName, setFileName] = useState("");
  return (
    <form action={action} className="flex flex-col gap-2">
      <p className="text-body-2-regular text-text-secondary">
        Satu baris untuk satu kebun. Kebun hanya diimpor untuk petani dengan izin_kertas = ya.{" "}
        <a href="/contoh-impor.csv" download className="font-semibold text-accent-700 underline">
          Unduh contoh CSV
        </a>
      </p>
      {/* A styled picker instead of the browser's own "Choose file" text, which ignores the page language. */}
      <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-neutral-300 p-4 text-body-2-regular hover:bg-neutral-50">
        <input name="file" type="file" accept=".csv,text/csv" required className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} />
        <span className={buttonClass("secondary", "small")}>Pilih berkas</span>
        <span className="truncate text-text-secondary">{fileName || "Belum ada berkas dipilih"}</span>
      </label>
      <button disabled={pending} className={button}>
        {pending ? "Mengimpor..." : "Impor"}
      </button>
      {state?.error && (
        <p role="alert" className="text-body-2-semibold text-text-primary">
          {state.error}
        </p>
      )}
      {state?.result && <ImportSummary result={state.result} />}
    </form>
  );
}
