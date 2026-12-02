import { ImageResponse } from "next/og";
import { OG_ALT } from "@/lib/site";

// Link preview for chats and social posts. Colors are the docs/DESIGN.md tokens; ImageResponse
// cannot read CSS variables, so they are written out here.
export const alt = OG_ALT;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STATUSES = [
  { label: "HIJAU", color: "#1E7A46", soft: "#E3F2E8" },
  { label: "KUNING", color: "#8A5A00", soft: "#FDF1D6" },
  { label: "MERAH", color: "#B3261E", soft: "#FBE4E2" },
  { label: "BIRU", color: "#1F5FAD", soft: "#E2ECF8" },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#F6F0E4",
          color: "#1E1B16",
        }}
      >
        <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: "#1F4D3A" }}>Kawit</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 60, fontWeight: 700, lineHeight: 1.1 }}>Setiap biji punya asal-usulnya.</div>
          <div style={{ display: "flex", fontSize: 32, color: "#6B6358" }}>
            Cek satelit, bukti petani, dan dossier EUDR untuk eksportir kopi di Kabupaten Bandung.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {STATUSES.map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                padding: "10px 24px",
                borderRadius: 9999,
                border: `2px solid ${s.color}`,
                background: s.soft,
                color: s.color,
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              {s.label}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
