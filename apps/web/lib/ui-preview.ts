import type { Kpis, BlockedLot } from "@/app/(exporter)/eksportir/data";
import type { PlotFeatures } from "@/app/(exporter)/eksportir/peta/data";
import type { QueueItem } from "@/app/(exporter)/eksportir/review/data";
import type { ExporterConsent, FarmerDelivery, FarmerPlot, FarmerRequest } from "@/app/(farmer)/petani/data";
import { DEMO_BIRU_PLOT, type TourFacts } from "@/lib/demo-tour";

export function isUiPreview(): boolean {
  return process.env.NODE_ENV === "development" && process.env.UI_PREVIEW === "1";
}

export const PREVIEW_EXPORTER_PROFILE = {
  name: "Kopi Raka Preanger",
  isDemo: true,
};

export const PREVIEW_KPIS: Kpis = {
  plots: 18,
  plots_verified: 13,
  farmers_consented: 12,
  farmers_mapped: 11,
  farmers_without_consent: 2,
  plots_to_review: 5,
  lots_ready: 2,
  lots_blocked: 1,
  verified_eu_g: 4250000,
};

export const PREVIEW_READY_EU_LOTS: { lot_id: string; code: string; weight_g: number }[] = [
  { lot_id: "lot-eu-01", code: "KWT-2026-EU01", weight_g: 2450000 },
  { lot_id: "lot-eu-02", code: "KWT-2026-EU02", weight_g: 1800000 },
];

export const PREVIEW_BLOCKED_LOTS: BlockedLot[] = [
  { lot_id: "lot-eu-03", code: "KWT-2026-EU03", ineligible: 1, deliveries: 4 },
];

export const PREVIEW_FARMERS_WITHOUT_CONSENT: {
  id: string;
  name: string;
  group: string;
  revoked: boolean;
}[] = [
  { id: "farmer-nc-01", name: "Dedi Suryana", group: "Kelompok Tani Margamulya", revoked: false },
  { id: "farmer-nc-02", name: "Tatang Koswara", group: "Kelompok Tani Sukamanah", revoked: true },
];

export const PREVIEW_TOUR_FACTS: TourFacts = {
  requested: true,
  answered: true,
  decided: false,
  merahMoved: false,
  dossier: false,
  euLotId: "lot-eu-01",
};

export const PREVIEW_PLOT_FEATURES: PlotFeatures = {
  points: {
    type: "FeatureCollection",
    features: [
      { type: "Feature", properties: { id: "plot-01", label: "Blok A1 - Pasirjambu", status: "HIJAU" }, geometry: { type: "Point", coordinates: [107.482, -7.124] } },
      { type: "Feature", properties: { id: "plot-02", label: "Blok A2 - Margamulya", status: "HIJAU" }, geometry: { type: "Point", coordinates: [107.562, -7.182] } },
      { type: "Feature", properties: { id: "plot-03", label: "Blok B1 - Petak 14 Perhutani", status: "BIRU" }, geometry: { type: "Point", coordinates: [107.579, -7.194] } },
      { type: "Feature", properties: { id: "plot-04", label: "Blok B2 - Lereng Patuha", status: "BIRU" }, geometry: { type: "Point", coordinates: [107.421, -7.163] } },
      { type: "Feature", properties: { id: "plot-05", label: "Blok C1 - Pangalengan Utara", status: "KUNING" }, geometry: { type: "Point", coordinates: [107.593, -7.168] } },
      { type: "Feature", properties: { id: "plot-06", label: "Blok C2 - Cikajang", status: "KUNING" }, geometry: { type: "Point", coordinates: [107.611, -7.205] } },
      { type: "Feature", properties: { id: "plot-07", label: "Blok D1 - Tegakan Terbuka", status: "MERAH" }, geometry: { type: "Point", coordinates: [107.542, -7.211] } },
      { type: "Feature", properties: { id: "plot-08", label: "Blok A3 - Warnasari", status: "HIJAU" }, geometry: { type: "Point", coordinates: [107.551, -7.175] } },
    ],
  },
  polygons: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { id: "plot-01", status: "HIJAU" },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [107.480, -7.122],
              [107.484, -7.122],
              [107.484, -7.126],
              [107.480, -7.126],
              [107.480, -7.122],
            ],
          ],
        },
      },
      {
        type: "Feature",
        properties: { id: "plot-03", status: "BIRU" },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [107.577, -7.192],
              [107.581, -7.192],
              [107.581, -7.196],
              [107.577, -7.196],
              [107.577, -7.192],
            ],
          ],
        },
      },
      {
        type: "Feature",
        properties: { id: "plot-07", status: "MERAH" },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [107.540, -7.209],
              [107.544, -7.209],
              [107.544, -7.213],
              [107.540, -7.213],
              [107.540, -7.209],
            ],
          ],
        },
      },
    ],
  },
};

export const PREVIEW_REVIEW_QUEUE: QueueItem[] = [
  {
    id: "plot-07",
    label: "Blok D1 - Tegakan Terbuka",
    farmer: "Asep Saepudin",
    group: "Kelompok Tani Margamulya",
    status: "MERAH",
    checkedAt: "2026-12-16T08:30:00Z",
    decision: null,
  },
  {
    id: "plot-03",
    label: "Blok B1 - Petak 14 Perhutani",
    farmer: "Ujang Rahmat",
    group: "LMDH Pangalengan",
    status: "BIRU",
    checkedAt: "2026-12-15T14:20:00Z",
    decision: null,
  },
  {
    id: "plot-04",
    label: "Blok B2 - Lereng Patuha",
    farmer: "Cecep Hermawan",
    group: "LMDH Ciwidey",
    status: "BIRU",
    checkedAt: "2026-12-14T11:10:00Z",
    decision: null,
  },
  {
    id: "plot-05",
    label: "Blok C1 - Pangalengan Utara",
    farmer: "Eman Sulaeman",
    group: "Kelompok Tani Sukamanah",
    status: "KUNING",
    checkedAt: "2026-12-13T09:45:00Z",
    decision: null,
  },
  {
    id: "plot-06",
    label: "Blok C2 - Cikajang",
    farmer: "Dadang Kurniawan",
    group: "Kelompok Tani Sukamanah",
    status: "KUNING",
    checkedAt: "2026-12-12T16:05:00Z",
    decision: null,
  },
];

export const PREVIEW_FARMER_PROFILE = {
  id: "farmer-demo-01",
  name: "Ujang Rahmat",
  isDemo: true,
  exporterId: "exporter-demo-01",
};

export const PREVIEW_FARMER_PLOTS: FarmerPlot[] = [
  {
    id: DEMO_BIRU_PLOT,
    label: "Kebun Leuweung Malabar",
    status: "BIRU",
    verified: false,
    openRequests: 1,
  },
  {
    id: "plot-02",
    label: "Kebun Pasirjambu Atas",
    status: "HIJAU",
    verified: true,
    openRequests: 0,
  },
  {
    id: "plot-05",
    label: "Kebun Margamulya Timur",
    status: "KUNING",
    verified: false,
    openRequests: 0,
  },
];

export const PREVIEW_FARMER_REQUESTS: FarmerRequest[] = [
  {
    id: "req-demo-01",
    plotId: DEMO_BIRU_PLOT,
    plot: "Kebun Leuweung Malabar",
    message: "Mohon kirim foto tanaman kopi di bawah pohon pelindung lengkap dengan titik GPS kebun dan PKS LMDH.",
    status: "terkirim",
    createdAt: "2026-12-16T07:15:00Z",
  },
  {
    id: "req-demo-02",
    plotId: "plot-02",
    plot: "Kebun Pasirjambu Atas",
    message: "Foto batas kebun sebelah utara sudah diterima dan terverifikasi.",
    status: "dijawab",
    createdAt: "2026-12-10T10:30:00Z",
  },
];

export const PREVIEW_FARMER_DELIVERIES: FarmerDelivery[] = [
  {
    id: "del-demo-01",
    date: "2026-12-14",
    grams: 185000,
    pricePerKg: 58000,
    plot: "Kebun Pasirjambu Atas",
    lot: { code: "KWT-2026-EU01", market: "eu" },
  },
  {
    id: "del-demo-02",
    date: "2026-12-08",
    grams: 140000,
    pricePerKg: 56500,
    plot: "Kebun Leuweung Malabar",
    lot: { code: "KWT-2026-EU03", market: "eu" },
  },
  {
    id: "del-demo-03",
    date: "2026-11-29",
    grams: 95000,
    pricePerKg: 49000,
    plot: "Kebun Margamulya Timur",
    lot: { code: "KWT-2026-REG02", market: "reguler" },
  },
];

export const PREVIEW_EXPORTER_CONSENTS: ExporterConsent[] = [
  {
    id: "exporter-demo-01",
    name: "Kopi Raka Preanger",
    active: true,
    since: "2026-10-12T08:00:00Z",
  },
  {
    id: "exporter-demo-02",
    name: "Koperasi Kopi Malabar",
    active: false,
    since: null,
  },
];

export const PREVIEW_PUBLIC_LOT = {
  code: "KWT-2026-EU01",
  market: "eu" as const,
  exporter: "Kopi Raka Preanger",
  exporter_city: "Kabupaten Bandung, Jawa Barat",
  exporter_email: "pemasaran@kopi-raka-preanger.example",
  is_demo: true,
  harvest_season: "Mei - September 2026",
  variety: "Sigarar Utang, Kartika",
  process: "Full Washed",
  altitude_min_m: 1400,
  altitude_max_m: 1650,
  villages: [
    { village: "Margamulya", kecamatan: "Pangalengan" },
    { village: "Warnasari", kecamatan: "Pangalengan" },
    { village: "Pasirjambu", kecamatan: "Pasirjambu" },
  ],
  plots: 12,
  plots_verified: 12,
  plots_clear: 9,
  plots_reviewed: 3,
  deliveries: 18,
  weight_g: 2450000,
  first_delivery: "2026-06-12",
  last_delivery: "2026-12-14",
  dossier_at: "2026-12-16T09:00:00Z",
};
