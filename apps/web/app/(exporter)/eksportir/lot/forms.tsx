"use client";

import { useActionState, useState } from "react";
import { createLot, recordDelivery, type FormState } from "./actions";
import type { FarmerPlots } from "./data";

const input = "min-h-[40px] rounded-md border border-border bg-surface px-sm";
const label = "flex flex-col gap-xs text-small font-medium";
const button =
  "min-h-[40px] rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60";

function Message({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p role={state.error ? "alert" : "status"} className="text-small font-semibold text-ink">
      {state.error ?? state.ok}
    </p>
  );
}

export function LotForm() {
  const [state, action, pending] = useActionState(createLot, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <h2 className="text-h2">Buat lot</h2>
      <div className="grid grid-cols-2 gap-sm">
        <label className={label}>
          Kode lot
          <input name="code" required placeholder="EU-2026-02" className={input} />
        </label>
        <label className={label}>
          Musim panen
          <input name="harvest_season" defaultValue="2026" className={input} />
        </label>
      </div>
      <fieldset className="flex gap-md text-small">
        <legend className="mb-xs font-medium">Pasar</legend>
        <label className="flex items-center gap-xs">
          <input type="radio" name="market" value="eu" required className="size-4 accent-primary" /> Eropa
        </label>
        <label className="flex items-center gap-xs">
          <input type="radio" name="market" value="reguler" className="size-4 accent-primary" /> Reguler
        </label>
      </fieldset>
      <button disabled={pending} className={button}>
        Buat lot
      </button>
      <Message state={state} />
    </form>
  );
}

export function DeliveryForm({ farmers }: { farmers: FarmerPlots[] }) {
  const [state, action, pending] = useActionState(recordDelivery, null);
  const [farmerId, setFarmerId] = useState("");
  const plots = farmers.find((f) => f.id === farmerId)?.plots ?? [];
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <h2 className="text-h2">Catat setoran</h2>
      <div className="grid grid-cols-2 gap-sm">
        <label className={label}>
          Petani
          <select name="farmer_id" required value={farmerId} onChange={(e) => setFarmerId(e.target.value)} className={input}>
            <option value="">Pilih petani</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Kebun
          <select name="plot_id" className={input} disabled={!farmerId}>
            <option value="">{plots.length ? "Pilih kebun" : "Tanpa kebun"}</option>
            {plots.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Berat green bean (kg)
          <input name="kg" required inputMode="decimal" placeholder="120" className={input} />
        </label>
        <label className={label}>
          Harga per kg (Rp)
          <input name="price" required inputMode="numeric" placeholder="110000" className={input} />
        </label>
        <label className={label}>
          Tanggal
          <input name="delivered_on" type="date" required defaultValue={today} className={input} />
        </label>
      </div>
      <p className="text-small text-muted">Setoran tanpa kebun hanya bisa masuk lot reguler.</p>
      <button disabled={pending} className={button}>
        Simpan setoran
      </button>
      <Message state={state} />
    </form>
  );
}
