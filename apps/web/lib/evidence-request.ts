// Evidence request text, WhatsApp share link, and the distance of a field photo from its plot.

export function requestMessage(plot: string, checklist: readonly string[]): string {
  return [
    `Mohon kirim bukti untuk ${plot}:`,
    ...checklist.map((item) => `- ${item}`),
    "Buka Kawit, menu Pesan, lalu tekan Kirim bukti saat berada di kebun.",
  ].join("\n");
}

/** wa.me link with the text prefilled. Without a phone number WhatsApp lets the user pick the chat. */
export function whatsappUrl(phone: string | null, text: string): string {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

type Geometry = { type: "Point" | "Polygon"; coordinates: unknown };

/** The plot's point, or the mean of a polygon's vertices (closing vertex excluded). */
export function plotAnchor(geometry: Geometry): [number, number] {
  if (geometry.type === "Point") return geometry.coordinates as [number, number];
  const ring = (geometry.coordinates as [number, number][][])[0].slice(0, -1);
  return [ring.reduce((s, c) => s + c[0], 0) / ring.length, ring.reduce((s, c) => s + c[1], 0) / ring.length];
}

/** Great-circle distance in metres between two [lon, lat] positions. */
export function distanceMeters([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6_371_008.8 * Math.asin(Math.sqrt(a));
}
