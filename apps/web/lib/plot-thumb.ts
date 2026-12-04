// A small window of the self-hosted Sentinel-2 image around one plot, cut with CSS from the same file
// the maps already load, so a list of plots shows real ground without another request per plot.

// The imagery file covers the demo-area bounds at this size (docs/ARCHITECTURE.md section 5).
export const IMAGERY_PX = { width: 4096, height: 3432 } as const;
const M_PER_DEG_LAT = 110_540;
const M_PER_DEG_LON_AT_EQUATOR = 111_320;

export type Bounds = [west: number, south: number, east: number, north: number];

/**
 * Background size and position that show `windowM` metres of ground, centred on the plot, in a
 * square of `sizePx`. Null when the plot lies outside the imagery.
 */
export function thumbStyle(lon: number, lat: number, bounds: Bounds, sizePx: number, windowM: number): { backgroundSize: string; backgroundPosition: string } | null {
  const [west, south, east, north] = bounds;
  if (lon < west || lon > east || lat < south || lat > north) return null;
  // Metres per image pixel along each axis; the image is a plain lon/lat grid, so they differ a little.
  const mPerPxX = ((east - west) * M_PER_DEG_LON_AT_EQUATOR * Math.cos((lat * Math.PI) / 180)) / IMAGERY_PX.width;
  const mPerPxY = ((north - south) * M_PER_DEG_LAT) / IMAGERY_PX.height;
  const width = IMAGERY_PX.width * ((sizePx * mPerPxX) / windowM);
  const height = IMAGERY_PX.height * ((sizePx * mPerPxY) / windowM);
  const x = ((lon - west) / (east - west)) * width - sizePx / 2;
  const y = ((north - lat) / (north - south)) * height - sizePx / 2;
  const px = (n: number) => `${Math.round(n * 10) / 10}px`;
  return { backgroundSize: `${px(width)} ${px(height)}`, backgroundPosition: `${px(-x)} ${px(-y)}` };
}
