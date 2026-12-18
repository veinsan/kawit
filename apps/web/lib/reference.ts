import { createClient } from "@/lib/supabase/server";
import { isUiPreview } from "@/lib/ui-preview";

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

// Reused for 50 of their 60 minutes, so the browser caches the 3.4 MB imagery across pages instead of
// downloading it again under a new token on every page. The files are reference layers with no personal
// data, readable by any signed-in user, and only signed-in exporter pages call this.
let reused: { urls: ReferenceUrls; until: number } | null = null;

// The bucket is private, so the map gets short-lived signed URLs.
export async function referenceUrls(): Promise<ReferenceUrls | null> {
  if (isUiPreview()) return null;
  // Read the session first: the clock below may only be read once the request is dynamic.
  const supabase = await createClient();
  if (reused && reused.until > Date.now()) return reused.urls;
  const names = Object.keys(FILES) as (keyof typeof FILES)[];
  const [{ data }, { data: area }] = await Promise.all([
    supabase.storage.from("reference").createSignedUrls(Object.values(FILES), 3600),
    supabase.from("ref_meta").select("value").eq("key", "demo_area").maybeSingle<{ value: { bounds: number[] } }>(),
  ]);
  if (!data || data.some((d) => !d.signedUrl) || area?.value.bounds.length !== 4) return null;
  const urls = {
    ...(Object.fromEntries(names.map((n, i) => [n, data[i].signedUrl])) as Record<keyof typeof FILES, string>),
    bounds: area.value.bounds as ReferenceUrls["bounds"],
  };
  reused = { urls, until: Date.now() + 50 * 60 * 1000 };
  return urls;
}
