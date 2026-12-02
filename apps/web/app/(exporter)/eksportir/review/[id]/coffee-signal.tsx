import { formatHa } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

type CoffeeSignal = {
  model: string;
  year: number;
  precision_jrc_forest: number;
  recall_jrc_forest: number | null;
  labelled_points: number;
};

const pct = (share: number) => `${(share * 100).toLocaleString("id-ID", { maximumFractionDigits: 0 })}%`;

// Shown only after the coffee layer passed the local validation (docs/ARCHITECTURE.md section 5.2):
// tools/geoprep/coffee.py load writes ref_meta.coffee_signal and fills coffee_ha only then.
export async function CoffeeSignal({ coffeeHa, analysisAreaHa }: { coffeeHa: number | null; analysisAreaHa: number }) {
  if (coffeeHa === null || analysisAreaHa <= 0) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("ref_meta").select("value").eq("key", "coffee_signal").maybeSingle<{ value: CoffeeSignal }>();
  if (!data) return null;
  const s = data.value;
  return (
    <p className="text-body-2-regular">
      <span className="font-semibold">Sinyal model kopi:</span> {pct(coffeeHa / analysisAreaHa)} luas analisis terbaca kopi (
      {formatHa(coffeeHa)}). {s.model} {s.year}, diuji pada {s.labelled_points} titik berlabel tim: presisi {pct(s.precision_jrc_forest)}
      {s.recall_jrc_forest !== null && `, recall ${pct(s.recall_jrc_forest)}`} di area hutan JRC. Bukti tambahan untuk reviewer; status tetap
      dihitung engine.
    </p>
  );
}
