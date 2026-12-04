"use client";

import { useActionState, useState } from "react";
import { createLot, recordDelivery, type FormState } from "./actions";
import type { FarmerPlots } from "./data";
import { buttonClass, fieldClass } from "@/lib/ui";

const input = fieldClass;
const label = "flex flex-col gap-1 text-body-2-medium";
const button = buttonClass("primary");

function Message({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p role={state.error ? "alert" : "status"} className="text-body-2-semibold text-text-primary">
      {state.error ?? state.ok}
    </p>
  );
}

export function LotForm() {
  const [state, action, pending] = useActionState(createLot, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          Kode lot
          <input name="code" required placeholder="EU-2026-02" className={input} />
        </label>
        <label className={label}>
          Musim panen
          <input name="harvest_season" defaultValue="2026" className={input} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          Varietas
          <input name="variety" placeholder="Sigarar Utang" className={input} />
        </label>
        <label className={label}>
          Proses
          <input name="process" placeholder="Full washed" className={input} />
        </label>
        <label className={label}>
          Ketinggian terendah (m)
          <input name="altitude_min_m" inputMode="numeric" placeholder="1300" className={input} />
        </label>
        <label className={label}>
          Ketinggian tertinggi (m)
          <input name="altitude_max_m" inputMode="numeric" placeholder="1600" className={input} />
        </label>
      </div>
      <fieldset className="flex gap-4 text-body-2-regular">
        <legend className="mb-1 font-medium">Pasar</legend>
        <label className="flex items-center gap-1">
          <input type="radio" name="market" value="eu" required className="size-4 accent-primary" /> Eropa
        </label>
        <label className="flex items-center gap-1">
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
    <form action={action} className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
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
      <p className="text-body-2-regular text-text-secondary">Setoran tanpa kebun hanya bisa masuk lot reguler.</p>
      <button disabled={pending} className={button}>
        Simpan setoran
      </button>
      <Message state={state} />
    </form>
  );
}
