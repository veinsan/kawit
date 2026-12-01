import { createClient } from "@/lib/supabase/server";

const FILES = {
  admin: "admin.geojson",
  forest2020: "forest2020.geojson",
  loss: "loss.geojson",
  forest_estate: "forest_estate.geojson",
  imagery2020: "imagery2020.jpg",
  imagery2024: "imagery2024.jpg",
} as const;

export type ReferenceUrls = Record<keyof typeof FILES, string> & {
  // lon_min, lat_min, lon_max, lat_max of the demo area; the imagery is georeferenced to it.
  bounds: [number, number, number, number];
};

// The bucket is private, so the map gets short-lived signed URLs.
export async function referenceUrls(): Promise<ReferenceUrls | null> {
  const supabase = await createClient();
  const names = Object.keys(FILES) as (keyof typeof FILES)[];
  const [{ data }, { data: area }] = await Promise.all([
    supabase.storage.from("reference").createSignedUrls(Object.values(FILES), 3600),
    supabase.from("ref_meta").select("value").eq("key", "demo_area").maybeSingle<{ value: { bounds: number[] } }>(),
  ]);
  if (!data || data.some((d) => !d.signedUrl) || area?.value.bounds.length !== 4) return null;
  return {
    ...(Object.fromEntries(names.map((n, i) => [n, data[i].signedUrl])) as Record<keyof typeof FILES, string>),
    bounds: area.value.bounds as ReferenceUrls["bounds"],
  };
}
