import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { watchCsp } from "./csp";

// The demo story in docs/BUSINESS.md section 15, end to end. It writes demo data, so it runs
// only with E2E_ALLOW_WRITES=1 and the local service role key, and removes its rows after.
const allowed = process.env.E2E_ALLOW_WRITES === "1" && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
test.skip(!allowed, "writes demo data; set E2E_ALLOW_WRITES=1 and SUPABASE_SERVICE_ROLE_KEY (local only)");
test.describe.configure({ mode: "serial" });

const BIRU_PLOT = "d0000000-0000-0000-0000-0000000000c2"; // Kebun Leuweung Malabar, Pak Asep
const MERAH_PLOT = "d0000000-0000-0000-0000-0000000000c4"; // Kebun Cikembang, Pak Dadang
// 1x1 PNG: the farmer view re-encodes any picture to JPEG before upload.
const PHOTO = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

const started = new Date().toISOString();

async function signIn(page: Page, role: "Eksportir" | "Petani") {
  await page.goto("/masuk");
  await page.getByRole("button", { name: `Masuk sebagai ${role}` }).click();
  await expect(page).toHaveURL(role === "Eksportir" ? /\/eksportir$/ : /\/petani\/kebunku$/);
}

test.afterAll(async () => {
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321", process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: evidence } = await admin.from("evidence").select("storage_path").eq("plot_id", BIRU_PLOT).gte("created_at", started);
  const photos = (evidence ?? []).flatMap((e) => (e.storage_path ? [e.storage_path] : []));
  if (photos.length) await admin.storage.from("evidence").remove(photos);
  await admin.from("evidence").delete().eq("plot_id", BIRU_PLOT).gte("created_at", started);
  await admin.from("evidence_requests").delete().eq("plot_id", BIRU_PLOT).gte("created_at", started);
  await admin.from("reviews").delete().eq("plot_id", BIRU_PLOT).gte("created_at", started);
  const { data: dossiers } = await admin.from("dossiers").select("id, geojson_path").gte("created_at", started);
  if (dossiers?.length) {
    await admin.storage.from("dossiers").remove(dossiers.map((d) => d.geojson_path));
    await admin.from("dossiers").delete().in("id", dossiers.map((d) => d.id));
  }
  // The core plots' deliveries start outside every lot (docs/ARCHITECTURE.md section 5.1).
  const { data: moved } = await admin.from("deliveries").select("id").eq("plot_id", MERAH_PLOT);
  await admin.from("lot_items").delete().in("delivery_id", (moved ?? []).map((d) => d.id));
  await admin.from("audit_logs").delete().gte("created_at", started);
});

test("BIRU plot: request evidence, farmer answers from the field, reviewer passes it", async ({ browser }) => {
  const exporter = await browser.newPage();
  const exporterCspClean = await watchCsp(exporter);
  await signIn(exporter, "Eksportir");
  await exporter.goto(`/eksportir/review/${BIRU_PLOT}`);
  await expect(exporter.getByRole("heading", { name: "Kebun Leuweung Malabar" })).toBeVisible();
  await exporter.getByRole("button", { name: "Minta bukti ke petani" }).click();
  // The action waits for the AI farmer message, up to its 8 s timeout, before the template takes over.
  await expect(exporter.getByText("Permintaan terkirim ke menu Pesan petani.")).toBeVisible({ timeout: 15_000 });
  await expect(exporter.getByRole("link", { name: "Kirim juga lewat WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\//);

  // Pak Asep's phone, standing in the plot.
  const phone = await browser.newContext({
    viewport: { width: 360, height: 800 },
    geolocation: { latitude: -7.27205, longitude: 107.59605, accuracy: 6 },
    permissions: ["geolocation"],
  });
  const farmer = await phone.newPage();
  const farmerCspClean = await watchCsp(farmer);
  await signIn(farmer, "Petani");
  await farmer.getByRole("link", { name: "Pesan", exact: true }).click();
  await farmer.getByRole("link", { name: "Kirim bukti" }).first().click();
  await expect(farmer.getByText("Permintaan dari eksportir")).toBeVisible();
  await farmer.locator("input[type=file]").setInputFiles({ name: "kebun.png", mimeType: "image/png", buffer: PHOTO });
  await farmer.getByRole("button", { name: "1. Ambil lokasi" }).click();
  await expect(farmer.getByText(/Lokasi tercatat/)).toBeVisible();
  await farmer.getByRole("button", { name: "3. Kirim bukti" }).click();
  await expect(farmer.getByText("Bukti terkirim")).toBeVisible();
  farmerCspClean();
  await phone.close();

  // Realtime: the open workspace shows the answer without a reload.
  await expect(exporter.getByText("menjawab permintaan", { exact: false })).toBeVisible({ timeout: 20_000 });
  await expect(exporter.getByText(/Diambil \d+ m dari titik kebun/)).toBeVisible();

  await exporter.getByRole("radio", { name: /Lolos dengan catatan/ }).check();
  await exporter.locator("textarea[name=reason]").fill("Foto agroforestri dari kebun, perjanjian LMDH tercatat.");
  await exporter.getByRole("button", { name: "Simpan keputusan" }).click();
  await expect(exporter.getByText("Terverifikasi: boleh masuk lot Eropa")).toBeVisible();
  exporterCspClean();
  await exporter.close();
});

test("MERAH delivery is refused by the EU lot and moved to the regular lot", async ({ page }) => {
  await signIn(page, "Eksportir");
  await page.goto("/eksportir/lot");
  await page.getByRole("link", { name: "EU-2026-01" }).click();
  await page.getByRole("button", { name: "Belum lolos" }).click();
  await page.getByLabel("Cari petani, kelompok, atau kebun").fill("Cikembang");
  await page.locator("label", { hasText: "Kebun Cikembang" }).first().locator("input[type=checkbox]").check();
  await page.getByRole("button", { name: /Masukkan 1 setoran ke lot ini/ }).click();
  await expect(page.getByText(/setoran ditolak: Setoran dari kebun yang belum lolos tidak bisa masuk lot Eropa/)).toBeVisible();
  await page.getByRole("button", { name: "Masukkan ke lot reguler" }).click();
  await expect(page.getByText(/dipindahkan|masuk ke REG-2026-01|lot reguler/i).first()).toBeVisible();
});

test("dossier for the EU lot, then the buyer's QR page", async ({ page }) => {
  await signIn(page, "Eksportir");
  await page.goto("/eksportir/lot");
  await page.getByRole("link", { name: "EU-2026-01" }).click();
  await page.getByRole("button", { name: "Buat dossier" }).click();
  await expect(page).toHaveURL(/\/dossier\//, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Lot EU-2026-01" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Unduh GeoJSON/ })).toBeVisible();

  await page.goto("/l/contoh");
  await expect(page.getByText(/^Dibuat \d+/)).toBeVisible();
});
