"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { buttonClass } from "@/lib/ui";

type Position = { lat: number; lon: number; accuracy: number };

// Farmer actions keep 56 px targets (docs/DESIGN.md) on BoardUI's button recipe.
const button = (variant: "primary" | "secondary", extra?: string) => buttonClass(variant, "medium", `h-14 w-full rounded-2xl text-title-3-semibold ${extra ?? ""}`);

// Phone photos are often 5 to 10 MB; 1600 px JPEG keeps evidence readable on a slow connection.
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("compress"))), "image/jpeg", 0.8),
  );
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

export function FieldUpdate({ farmerId, plotId, requestId }: { farmerId: string; plotId: string; requestId: string | null }) {
  const [position, setPosition] = useState<Position | null>(null);
  const [locating, setLocating] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  function locate() {
    if (!navigator.geolocation) return setError("HP ini tidak bisa membaca lokasi.");
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy });
        setLocating(false);
      },
      () => {
        setError("Lokasi tidak terbaca. Nyalakan GPS dan izinkan lokasi, lalu coba lagi.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  function pickPhoto(file: File | undefined) {
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function send() {
    setState("sending");
    setError(null);
    const supabase = createClient();
    let storagePath: string | null = null;
    try {
      if (photo) {
        let body: Blob = photo;
        let type = photo.type;
        try {
          body = await compress(photo);
          type = "image/jpeg";
        } catch {
          // This browser cannot decode the file (for example HEIC); send it as it is.
        }
        storagePath = `${farmerId}/${plotId}/${crypto.randomUUID()}.${type.split("/")[1] ?? "jpg"}`;
        const { error: upload } = await supabase.storage.from("evidence").upload(storagePath, body, { contentType: type });
        if (upload) throw upload;
      }
      // Six decimals as everywhere else in Kawit; accuracy in metres.
      const { error: insert } = await supabase.from("evidence").insert({
        plot_id: plotId,
        request_id: requestId,
        kind: photo ? "photo" : "gps",
        storage_path: storagePath,
        lat: position ? round(position.lat, 6) : null,
        lon: position ? round(position.lon, 6) : null,
        accuracy_m: position ? round(position.accuracy, 2) : null,
      });
      if (insert) throw insert;
      setState("sent");
    } catch (cause) {
      // Kept in the console for support; the message holds no personal data.
      console.error("evidence upload failed", cause);
      setState("idle");
      setError("Bukti belum terkirim. Periksa sinyal, lalu tekan Kirim lagi.");
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className="flex flex-col gap-4 rounded-3xl border border-status-hijau bg-status-hijau-soft p-6">
        <p className="text-title-1-bold text-status-hijau">Bukti terkirim</p>
        <p>Eksportir akan memeriksa bukti ini. Terima kasih.</p>
        <Link href="/petani/kebunku" className={button("primary")}>
          Kembali ke Kebunku
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={locate} disabled={locating} className={button("secondary")}>
        {locating ? "Membaca lokasi..." : position ? "Ambil lokasi lagi" : "1. Ambil lokasi"}
      </button>
      {position && (
        <p role="status">
          Lokasi tercatat. Akurasi sekitar <span className="font-bold tabular-nums">{Math.round(position.accuracy)} m</span>
          {position.accuracy > 30 && ". Kurang tepat, coba di tempat terbuka."}
        </p>
      )}

      <label className={button("secondary", "cursor-pointer focus-within:ring-2 focus-within:ring-accent-gold focus-within:ring-offset-2")}>
        {photo ? "Ganti foto" : "2. Ambil foto kebun"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => pickPhoto(e.target.files?.[0])}
        />
      </label>
      {preview && (
        // A local object URL, which next/image cannot optimise.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Foto kebun yang akan dikirim" className="max-h-[240px] w-full rounded-3xl object-cover" />
      )}

      <button
        type="button"
        onClick={send}
        disabled={state === "sending" || (!photo && !position)}
        aria-describedby={!photo && !position ? "kirim-hint" : undefined}
        className={button("primary")}
      >
        {state === "sending" ? "Mengirim..." : "3. Kirim bukti"}
      </button>
      {!photo && !position && (
        <p id="kirim-hint" className="text-body-2-regular text-text-secondary">
          Ambil lokasi atau foto kebun terlebih dahulu untuk mengaktifkan tombol kirim.
        </p>
      )}
      {error && (
        <p role="alert" className="font-semibold text-status-merah">
          {error}
        </p>
      )}
    </div>
  );
}
