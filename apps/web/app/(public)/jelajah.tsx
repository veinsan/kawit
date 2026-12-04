"use client";

import Image from "next/image";
import Link from "next/link";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { BatikCornerRibbons, HeroCrest, MegaMendungWaves } from "@/components/hero-cultural-layers";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "@/components/icons";
import { STATUS_STYLES, StatusBadge, StatusIcon, type PlotStatus, STATUS_LABEL } from "@/components/status-badge";
import { rubberBand, swipeTarget } from "@/lib/carousel";
import { buttonClass } from "@/lib/ui";
import { TryExporterButton } from "./masuk/sign-in-forms";

type Stop = {
  name: string;
  area: string;
  status: PlotStatus | null; // null: the lot that closes the tour
  image: string;
  alt: string;
  x: string; // pin position on the map image, in percent
  y: string;
  seen: string;
  action: string;
  outcome: string;
};

// Illustrative tour over the demo area. Statuses and rules follow docs/ARCHITECTURE.md section 4.
const STOPS: Stop[] = [
  {
    name: "Kebun Cibeureum",
    area: "Kertasari",
    status: "HIJAU",
    image: "/assets/diorama-hijau-cutout.webp",
    alt: "Diorama kebun kopi terbuka dengan pondok petani",
    x: "35%",
    y: "60%",
    seen: "Pada 2020 lahan ini bukan hutan, dan sejak itu tidak ada tutupan pohon yang hilang.",
    action: "Kebun ini langsung lolos cek tanpa perlu review, jadi setorannya boleh masuk lot Eropa.",
    outcome: "Masuk lot Eropa",
  },
  {
    name: "Kebun Pasir Jambu",
    area: "Ibun",
    status: "KUNING",
    image: "/assets/diorama-kuning-cutout.webp",
    alt: "Diorama kebun kopi di bawah tajuk pohon naungan yang rapat",
    x: "26%",
    y: "41%",
    seen: "Peta hutan 2020 membaca pohon naungan di atas kopi sebagai hutan.",
    action: "Belum tentu masalah. Petani diminta mengirim foto kebun dengan GPS, lalu reviewer yang memutuskan.",
    outcome: "Masuk setelah bukti diterima",
  },
  {
    name: "Kebun Leuweung Malabar",
    area: "Pangalengan",
    status: "BIRU",
    image: "/assets/diorama-biru-cutout.webp",
    alt: "Diorama kopi agroforestri di dalam kawasan hutan dengan patok batas",
    x: "42%",
    y: "24%",
    seen: "Kebunnya ada di kawasan hutan negara yang dikelola Perhutani.",
    action: "Kebun ini masuk jalur kawasan hutan. Eksportir meminta bukti kerja sama LMDH atau izin perhutanan sosial, dan keputusan reviewer tercatat di audit log.",
    outcome: "Masuk setelah bukti LMDH",
  },
  {
    name: "Kebun Cikembang",
    area: "Kertasari",
    status: "MERAH",
    image: "/assets/diorama-merah-cutout.webp",
    alt: "Diorama lahan dengan separuh hutan dan separuh bekas tebangan",
    x: "73%",
    y: "70%",
    seen: "Tutupan pohon hilang pada 2022, setelah batas EUDR 31 Desember 2020.",
    action: "Setorannya tidak bisa masuk lot Eropa dan dipindah ke lot reguler. Kopinya tetap terjual, hanya tidak ke Eropa.",
    outcome: "Lot reguler",
  },
  {
    name: "Lot EU-2026-01",
    area: "Gudang eksportir",
    status: null,
    image: "/assets/diorama-lot-cutout.webp",
    alt: "Diorama gudang eksportir dengan tumpukan karung kopi dan kontainer",
    x: "44%",
    y: "73%",
    seen: "Lot Eropa hanya menerima setoran dari kebun yang sudah lolos.",
    action: "Dossier untuk importir dibuat sekali klik, berisi file GeoJSON format TRACES dan halaman siap cetak.",
    outcome: "",
  },
];

const LAST = STOPS.length - 1;
const PLOTS = STOPS.slice(0, LAST);
const DIVE_MS = 340;

const ROUTE_COLOR: Record<PlotStatus, string> = {
  HIJAU: "var(--color-status-hijau)",
  KUNING: "var(--color-status-kuning)",
  BIRU: "var(--color-status-biru)",
  MERAH: "var(--color-status-merah)",
};

/** Curved cartographic traceability routes connecting each coffee plot to the EU exporter warehouse. */
function TraceabilityRoutes({ activePin }: { activePin: number | null }) {
  const lot = STOPS[LAST];
  const lx = Number.parseFloat(lot.x) * 1.6;
  const ly = Number.parseFloat(lot.y) * 0.9;

  return (
    <svg
      viewBox="0 0 160 90"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      {PLOTS.map((plot, i) => {
        const px = Number.parseFloat(plot.x) * 1.6;
        const py = Number.parseFloat(plot.y) * 0.9;
        const mx = (px + lx) / 2 + (py < ly ? -6 : 6);
        const my = (py + ly) / 2 - 8;
        const d = `M ${px} ${py} Q ${mx} ${my} ${lx} ${ly}`;
        const isMerah = plot.status === "MERAH";
        const highlighted = activePin === i || (activePin === LAST && !isMerah);
        const color = plot.status ? ROUTE_COLOR[plot.status] : "var(--color-accent-700)";

        return (
          <path
            key={plot.name}
            d={d}
            fill="none"
            stroke={highlighted ? color : "var(--color-accent-700)"}
            strokeWidth={highlighted ? 2.2 : 1.1}
            strokeDasharray={isMerah ? "3 4" : "5 4"}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className={`transition-opacity duration-300 ${
              highlighted ? "hero-route-active opacity-90" : activePin !== null ? "opacity-10" : "opacity-22"
            }`}
          />
        );
      })}
    </svg>
  );
}

function Pin({ stop, i, seen, active, dimmed, onHover, onOpen, pinRef }: {
  stop: Stop;
  i: number;
  seen: boolean;
  active: boolean;
  dimmed: boolean;
  onHover: (hovered: boolean) => void;
  onOpen: () => void;
  pinRef: (el: HTMLButtonElement | null) => void;
}) {
  const style = stop.status ? STATUS_STYLES[stop.status] : null;
  return (
    <button
      ref={pinRef}
      type="button"
      onClick={onOpen}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
      aria-label={stop.status ? `Lihat ${stop.name}, status ${STATUS_LABEL[stop.status]}` : `Lihat ${stop.name}`}
      className={`animate-condense hero-pin-depth group absolute flex min-h-11 min-w-11 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-accent-950 ${
        active ? "z-20 opacity-100" : dimmed ? "z-10 opacity-65" : "z-10 opacity-100"
      }`}
      style={{ left: stop.x, top: stop.y, "--i": i } as CSSProperties}
    >
      <span className="relative flex size-9 items-center justify-center">
        {active && (
          <>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-1.5 rounded-full border opacity-65 ${style ? `${style.soft} ${style.border}` : "border-accent-700 bg-accent-50"}`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full border-2 ${style ? style.border : "border-accent-700"} [animation:pulse-ring_1.4s_var(--ease-out-expo)_infinite]`}
            />
          </>
        )}
        <span
          className={`liquid glass relative flex size-9 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 group-active:scale-95 ${
            style ? style.text : "text-accent-700"
          }`}
        >
          {stop.status ? <StatusIcon status={stop.status} size={18} /> : <span className="size-2.5 rotate-45 rounded-[2px] bg-current" />}
        </span>
      </span>
      <span
        className={`relative z-10 hidden flex-col items-start rounded-xl border bg-background-primary-default/95 px-3 py-1.5 text-left whitespace-nowrap shadow-[0_8px_20px_-8px_rgba(14,31,24,0.28)] transition-[transform,border-color,box-shadow] duration-250 ease-[var(--ease-out-expo)] md:flex ${
          active
            ? "translate-x-1 -translate-y-0.5 border-accent-gold/65 shadow-[0_14px_28px_-10px_rgba(14,31,24,0.34)]"
            : "border-accent-700/15"
        }`}
      >
        <span className="flex items-center gap-1.5 text-body-2-semibold text-text-primary">
          {stop.name}
          {seen && (
            <span className="text-accent-700" aria-hidden="true">
              <CheckIcon size={14} />
            </span>
          )}
        </span>
        {active && (
          <span className="text-caption-1-semibold text-text-secondary">
            {stop.area}
            {stop.status ? `, ${STATUS_LABEL[stop.status]}` : ""}
            {stop.outcome ? `, ${stop.outcome}` : ""}
          </span>
        )}
      </span>
    </button>
  );
}

function LotCard({ seen, onOpen }: { seen: number[]; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-h-11 items-center gap-3 rounded-3xl border border-accent-gold/45 bg-accent-900/88 p-2.5 pr-4 text-left text-text-white shadow-[0_18px_38px_-14px_rgba(4,20,15,0.55),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md outline-none transition-[transform,background-color,border-color] duration-250 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:border-accent-gold/80 hover:bg-accent-800/95 focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-accent-950 active:scale-[0.99]"
    >
      <Image src="/assets/step-dossier.webp" alt="" width={48} height={48} className="size-12" />
      <span className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-body-2-semibold text-text-white">
          <span>Lot EU-2026-01</span>
          <span aria-hidden="true" className="text-accent-gold transition-transform duration-200 group-hover:translate-x-0.5">
            <ArrowRightIcon size={14} />
          </span>
        </span>
        <span className="text-body-2-regular text-text-white/80">
          {seen.length} dari {PLOTS.length} kebun diperiksa
        </span>
        <span className="flex gap-1" aria-hidden="true">
          {PLOTS.map((p, i) => (
            <span
              key={p.name}
              className={`h-1.5 w-6 rounded-full transition-colors duration-300 ${
                seen.includes(i) && p.status ? `${STATUS_STYLES[p.status].text} bg-current` : "bg-white/25"
              }`}
            />
          ))}
        </span>
      </span>
    </button>
  );
}

function Slide({ stop, i, current }: { stop: Stop; i: number; current: boolean }) {
  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${i + 1} dari ${STOPS.length}`}
      inert={!current}
      className="h-full w-full shrink-0 overflow-y-auto px-4 pt-[128px] pb-[108px] sm:px-6 lg:overflow-visible lg:pt-[120px] lg:pb-[112px]"
    >
      <div className="mx-auto grid w-full max-w-[1120px] items-start gap-5 lg:h-full lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-10">
        <div className="slide-parallax-visual relative mx-auto w-full max-w-[340px] sm:max-w-[520px] lg:max-w-[760px]">
          <div className="slide-diorama-3d relative w-full">
            <Image
              src={stop.image}
              alt={stop.alt}
              width={1200}
              height={800}
              loading="eager"
              unoptimized
              draggable={false}
              className="h-auto w-full select-none drop-shadow-[0_32px_48px_rgba(4,20,15,0.58)]"
            />
            {stop.status === "KUNING" && (
              <figure className="slide-lens-3d absolute top-[6%] right-[8%] flex flex-col items-center">
                <div className="liquid glass rounded-full p-1.5">
                  <div className="relative size-[96px] overflow-hidden rounded-full sm:size-[120px]">
                    <Image src="/assets/lens-satellite.webp" alt="Citra satelit ilustrasi: tajuk pohon naungan menutupi kopi sehingga terbaca hutan" fill sizes="120px" className="scale-110 object-cover" />
                  </div>
                </div>
                <figcaption className="glass-strong -mt-2 rounded-full px-3 py-1 text-body-2-semibold text-text-primary">
                  Satelit: hutan? <span className="font-normal text-text-secondary">(ilustrasi)</span>
                </figcaption>
              </figure>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-4 text-text-white">
          <div className="slide-parallax-head flex flex-col gap-4">
            <h2 className="text-display-4-semibold uppercase text-text-white">{stop.name}</h2>
            <p className="-mt-2 text-text-white/70">{stop.area} (Data contoh)</p>
            {stop.status && (
              <div>
                <StatusBadge status={stop.status} />
              </div>
            )}
          </div>
          <dl className="flex flex-col gap-3">
            <div className="slide-parallax-card-1 flex flex-col gap-1 rounded-2xl border border-white/14 bg-white/[0.08] px-4 py-3 backdrop-blur-md transition-colors duration-200 hover:border-accent-gold/50 hover:bg-white/[0.12]">
              <dt className="text-body-2-semibold text-accent-200">{stop.status ? "Yang dibaca satelit" : "Aturan lot"}</dt>
              <dd className="text-text-white/92">{stop.seen}</dd>
            </div>
            <div className="slide-parallax-card-2 flex flex-col gap-1 rounded-2xl border border-white/14 bg-white/[0.08] px-4 py-3 backdrop-blur-md transition-colors duration-200 hover:border-accent-gold/50 hover:bg-white/[0.12]">
              <dt className="text-body-2-semibold text-accent-200">Yang dilakukan Kawit</dt>
              <dd className="text-text-white/92">{stop.action}</dd>
            </div>
          </dl>
          {!stop.status && (
            <div className="slide-parallax-card-2 flex flex-col gap-4">
              {/* One shared grid (subgrid rows), so the badge column fits the widest label and names line up. */}
              <ul className="grid gap-y-2 sm:grid-cols-[max-content_max-content_1fr] sm:gap-x-3">
                {PLOTS.map((p) => (
                  <li key={p.name} className="grid grid-cols-[auto_1fr] items-center gap-x-2.5 gap-y-0.5 text-body-2-regular sm:col-span-3 sm:grid-cols-subgrid">
                    <span className="justify-self-start">{p.status && <StatusBadge status={p.status} />}</span>
                    <span className="font-medium text-text-white">{p.name}</span>
                    <span className="col-span-2 pl-1 text-caption-1-regular text-text-white/70 sm:col-span-1 sm:pl-0 sm:text-right sm:text-body-2-regular">{p.outcome}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <a href="#demo" className={buttonClass("primary", "medium", "gap-2 px-4")}>
                  Coba sebagai eksportir <ArrowRightIcon size={18} />
                </a>
                <Link href="/l/contoh" className={buttonClass("secondary", "medium", "px-4")}>
                  Lihat halaman pembeli
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// The landing hero: an illustrated map of the demo area, then a swipeable tour of four plots and their lot.
export function Jelajah() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState<number[]>([]);
  const [diving, setDiving] = useState<number | null>(null);
  const [returned, setReturned] = useState(false);
  const [activePin, setActivePin] = useState<number | null>(null);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const carousel = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const parallax = useRef<HTMLDivElement>(null);
  const pointer = useRef({ id: -1, x: 0, prevX: 0, prevT: 0, velocity: 0, moved: false });
  const gimbal = useRef({ tx: 0, ty: 0, cx: 0, cy: 0, raf: 0 });

  function go(i: number) {
    const next = Math.max(0, Math.min(LAST, i));
    setIndex(next);
    if (next < LAST) setSeen((s) => (s.includes(next) ? s : [...s, next]));
  }

  function openStop(i: number) {
    window.dispatchEvent(new CustomEvent("kawit:chime", { detail: { index: i + 2 } }));
    if (open) return go(i);
    setDiving(i);
    window.setTimeout(() => {
      setDiving(null);
      setOpen(true);
      go(i);
    }, DIVE_MS);
  }

  function backToMap() {
    setOpen(false);
    setReturned(true);
  }

  // Focus follows the view: the carousel when it opens, the last pin when the map returns.
  useEffect(() => {
    if (open) carousel.current?.focus({ preventScroll: true });
    else if (returned) pins.current[Math.min(index, LAST)]?.focus({ preventScroll: true });
    // Only on view changes; index is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function onKeyDown(e: KeyboardEvent) {
    if (!open) return;
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === "Escape") backToMap();
    else return;
    e.preventDefault();
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    pointer.current = { id: e.pointerId, x: e.clientX, prevX: e.clientX, prevT: e.timeStamp, velocity: 0, moved: false };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    if (p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    if (!p.moved) {
      if (Math.abs(dx) < 6) return;
      // Capture only once it is a drag, so taps still reach the buttons inside the slide.
      p.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    // Speed of the latest movement, so a release keeps the flick it ended with.
    p.velocity = (e.clientX - p.prevX) / Math.max(1, e.timeStamp - p.prevT);
    p.prevX = e.clientX;
    p.prevT = e.timeStamp;
    const pastEdge = (index === 0 && dx > 0) || (index === LAST && dx < 0);
    setDrag(pastEdge ? rubberBand(dx, e.currentTarget.clientWidth) : dx);
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    if (p.id !== e.pointerId) return;
    p.id = -1;
    if (!p.moved) return;
    // A pause before letting go cancels the flick.
    const velocity = e.timeStamp - p.prevT > 80 ? 0 : p.velocity;
    const target = e.type === "pointercancel" ? index : swipeTarget(index, e.clientX - p.x, velocity, e.currentTarget.clientWidth, LAST);
    setDragging(false);
    setDrag(0);
    go(target);
  }

  // A drag must not also click the link or button it started on.
  function onClickCapture(e: MouseEvent) {
    if (pointer.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      pointer.current.moved = false;
    }
  }

  // Smooth inertial 3D gimbal loop: interpolates pointer target into --px/--py at 60fps.
  useEffect(() => {
    const g = gimbal.current;
    return () => {
      if (g.raf) window.cancelAnimationFrame(g.raf);
    };
  }, []);

  function kickGimbal() {
    const g = gimbal.current;
    if (g.raf) return;
    const step = () => {
      g.cx += (g.tx - g.cx) * 0.09;
      g.cy += (g.ty - g.cy) * 0.09;

      const sx = g.cx.toFixed(4);
      const sy = g.cy.toFixed(4);
      heroRef.current?.style.setProperty("--px", sx);
      heroRef.current?.style.setProperty("--py", sy);
      parallax.current?.style.setProperty("--px", sx);
      parallax.current?.style.setProperty("--py", sy);
      parallax.current?.style.setProperty("--mx", `${((g.cx + 0.5) * 100).toFixed(1)}%`);
      parallax.current?.style.setProperty("--my", `${((g.cy + 0.5) * 100).toFixed(1)}%`);

      if (Math.abs(g.tx - g.cx) > 0.0008 || Math.abs(g.ty - g.cy) > 0.0008) {
        g.raf = window.requestAnimationFrame(step);
      } else {
        g.cx = g.tx;
        g.cy = g.ty;
        g.raf = 0;
      }
    };
    g.raf = window.requestAnimationFrame(step);
  }

  function onHeroPointerMove(e: PointerEvent<HTMLElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    gimbal.current.tx = (e.clientX - box.left) / box.width - 0.5;
    gimbal.current.ty = (e.clientY - box.top) / box.height - 0.5;
    kickGimbal();
  }

  function onHeroPointerLeave() {
    gimbal.current.tx = 0;
    gimbal.current.ty = 0;
    kickGimbal();
    setActivePin(null);
  }

  const focus = STOPS[diving ?? index];

  return (
    <section
      ref={heroRef}
      aria-labelledby="hero-title"
      onKeyDown={onKeyDown}
      onPointerMove={onHeroPointerMove}
      onPointerLeave={onHeroPointerLeave}
      className="relative isolate flex min-h-[700px] flex-col overflow-hidden bg-[linear-gradient(180deg,#04140F_0%,#071E17_28%,#0B2B21_46%,rgb(11_43_33_/_0.8)_58%,rgb(15_59_46_/_0.5)_69%,rgb(15_59_46_/_0.22)_79%,rgb(15_59_46_/_0.06)_87%,transparent_94%)] lg:h-[min(100dvh,980px)] lg:min-h-[760px]"
    >
      {/* Layer 0: Deep Priangan topographic contours, emerald/gold glow & aksara watermark. */}
      <MegaMendungWaves />

      {/* Layer 5: Foreground sweeping Batik Kawung corner ribbons, coffee leaves & compass. */}
      {!open && <BatikCornerRibbons />}

      {/* Clouds part once on load. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        <span className="absolute top-[10%] -left-[15%] h-[90%] w-[75%] -translate-x-[75%] rounded-full bg-accent-950/80 opacity-0 blur-3xl [animation:part-left_1700ms_var(--ease-out-expo)_200ms_both]" />
        <span className="absolute top-[5%] -right-[15%] h-[95%] w-[75%] translate-x-[75%] rounded-full bg-accent-950/80 opacity-0 blur-3xl [animation:part-right_1700ms_var(--ease-out-expo)_200ms_both]" />
      </div>

      {!open && (
        <div className="relative flex flex-1 flex-col items-center px-4 pt-[86px] sm:pt-[94px] [mask-image:linear-gradient(180deg,black_0%,black_88%,transparent_100%)]">
          {/* Layer 2: Kawung crest, headline & concise lead rising upward on scroll. */}
          <div className="hero-layer-copy relative z-10 flex flex-col items-center">
            <HeroCrest />
            <h1 id="hero-title" className="animate-rise text-center text-balance text-display-4-semibold text-text-white md:text-display-2-semibold">
              Setiap biji punya asal-usulnya.
            </h1>
            <p className="animate-rise mt-1.5 max-w-[64ch] text-center text-balance text-headline-regular text-text-white/75 [--i:1]">
              Mulai 30 Desember 2026, importir besar dan menengah di Uni Eropa hanya boleh membeli kopi dari kebun yang terbukti tidak membuka hutan setelah 2020. Kawit membantu eksportir kopi kecil di Kabupaten Bandung menyiapkan bukti itu untuk tiap kebun pemasoknya.
            </p>
            {/* Under the lead, so the actions never sit on top of a pin. */}
            <div className="animate-rise mt-5 flex flex-wrap items-center justify-center gap-3 [--i:2]">
              {/* On the dark hero the main action is the light one; the second is an outline. */}
              <TryExporterButton className={buttonClass("secondary", "medium", "h-11 gap-2 rounded-full px-5 font-semibold text-accent-900 shadow-md")}>
                Coba sebagai eksportir <ArrowRightIcon size={18} />
              </TryExporterButton>
              <button
                type="button"
                onClick={() => openStop(0)}
                className="inline-flex h-11 items-center rounded-full border border-white/30 px-5 text-body-medium text-text-white outline-none transition-colors duration-150 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                Lihat kebun contoh
              </button>
            </div>
          </div>

          {/* Layer 3 & 4: Illustrated 3D highland map + floating pins. */}
          <div className="hero-layer-stage flex w-full flex-1 items-center justify-center">
          <div
            className="relative aspect-[16/9] w-full max-w-[1220px] sm:w-[min(126%,1220px,calc((100dvh_-_270px)*1.7778))] sm:min-w-[580px]"
            style={
              diving !== null
                ? { transformOrigin: `${focus.x} ${focus.y}`, transform: "scale(1.7)", opacity: 0, filter: "blur(6px)", transition: `transform ${DIVE_MS}ms var(--ease-out-expo), opacity ${DIVE_MS}ms var(--ease-out-expo), filter ${DIVE_MS}ms var(--ease-out-expo)` }
                : returned
                  ? { transformOrigin: `${focus.x} ${focus.y}`, animation: "map-return 520ms var(--ease-out-expo) both" }
                  : undefined
            }
          >
            <div ref={parallax} className="parallax absolute inset-0">
              <Image
                src="/assets/jelajah-map-cutout.webp"
                alt="Peta ilustrasi 3D dataran tinggi Kabupaten Bandung: gunung, kebun kopi bernaungan, danau, dan desa"
                fill
                priority
                unoptimized
                draggable={false}
                className="animate-unveil object-contain select-none drop-shadow-[0_34px_52px_rgba(4,20,15,0.62)]"
              />
              {/* Subtle pointer-following highland daylight sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_48%,transparent_72%)]"
                style={{
                  background: "radial-gradient(380px circle at var(--mx, 50%) var(--my, 45%), rgb(255 255 255 / 0.22), transparent 70%)",
                }}
              />
              <TraceabilityRoutes activePin={activePin} />
              {STOPS.map((stop, i) => (
                <Pin
                  key={stop.name}
                  stop={stop}
                  i={i}
                  seen={seen.includes(i)}
                  active={activePin === i}
                  dimmed={activePin !== null && activePin !== i}
                  onHover={(hovered) => setActivePin(hovered ? i : (cur) => (cur === i ? null : cur))}
                  onOpen={() => openStop(i)}
                  pinRef={(el) => {
                    pins.current[i] = el;
                  }}
                />
              ))}
            </div>
          </div>
          </div>
          <p className="relative z-10 pb-2 text-center text-body-2-regular text-accent-900/75 lg:pb-6">
            {activePin !== null
              ? `${STOPS[activePin].name}, ${STOPS[activePin].area}. Ketuk untuk melihat detail.`
              : "Ketuk salah satu kebun untuk melihat hasil cek satelitnya. Semua kebun di sini data contoh."}
          </p>
          {/* Mobile quick-pick strip so phone users can read & tap every stop without guessing pin icons */}
          <div className="relative z-10 flex w-full max-w-[540px] gap-1.5 overflow-x-auto pb-3 md:hidden" aria-label="Pilih lokasi kebun">
            {STOPS.map((stop, i) => {
              const style = stop.status ? STATUS_STYLES[stop.status] : null;
              const visited = seen.includes(i);
              return (
                <button
                  key={stop.name}
                  type="button"
                  onClick={() => openStop(i)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-accent-700/20 bg-background-primary-default/95 px-3.5 text-body-2-semibold text-text-primary shadow-xs outline-none transition-colors hover:border-accent-gold/60 focus-visible:ring-2 focus-visible:ring-accent-gold"
                >
                  <span className={style ? style.text : "text-accent-700"} aria-hidden="true">
                    {stop.status ? <StatusIcon status={stop.status} size={15} /> : <span className="inline-block size-2 rotate-45 rounded-[1px] bg-current" />}
                  </span>
                  <span>{stop.name}</span>
                  {visited && (
                    <span className="text-accent-700" aria-hidden="true">
                      <CheckIcon size={13} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {open && (
        <div
          ref={carousel}
          tabIndex={-1}
          role="region"
          aria-roledescription="carousel"
          aria-label="Jelajah kebun"
          className="animate-rise relative flex-1 overflow-hidden outline-none"
        >
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={onClickCapture}
            className="flex h-full touch-pan-y"
            style={{
              transform: `translate3d(calc(${-index * 100}% + ${drag}px), 0, 0)`,
              transition: dragging ? "none" : "transform 820ms var(--ease-spring)",
            }}
          >
            {STOPS.map((stop, i) => (
              <Slide key={stop.name} stop={stop} i={i} current={i === index} />
            ))}
          </div>

          <div className="pointer-events-none absolute inset-x-0 top-[76px] z-10 px-4 sm:top-[104px] sm:px-6">
            <div className="mx-auto w-full max-w-[1120px]">
              <button type="button" onClick={backToMap} title="Kembali ke peta (Esc)" className={buttonClass("secondary", "medium", "hero-wing-left pointer-events-auto gap-2 rounded-full px-4")}>
                <ArrowLeftIcon size={18} /> Peta kebun
              </button>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex justify-center sm:bottom-[30px]">
            <div className="slide-parallax-controls pointer-events-auto flex items-center gap-1 rounded-full border border-accent-gold/45 bg-accent-900/88 p-1 shadow-[0_18px_38px_-14px_rgba(4,20,15,0.55)] backdrop-blur-md">
              <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Sebelumnya" className={buttonClass("ghost", "medium", "h-11 w-11 rounded-full border-white/15 bg-white/10 px-0 text-text-white hover:border-accent-gold/65 hover:bg-white/20 disabled:opacity-35")}>
                <ArrowLeftIcon size={18} />
              </button>
              {STOPS.map((stop, i) => (
                <button
                  key={stop.name}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${i + 1} dari ${STOPS.length}: ${stop.name}`}
                  aria-current={i === index ? "step" : undefined}
                  className="flex h-11 min-w-7 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                >
                  <span
                    className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${
                      i === index ? "w-5 bg-accent-gold" : "w-2 bg-white/35"
                    }`}
                  />
                </button>
              ))}
              <span className="px-1.5 text-caption-1-semibold tabular-nums text-text-white/75" aria-hidden="true">
                {index + 1}/{STOPS.length}
              </span>
              <button type="button" onClick={() => go(index + 1)} disabled={index === LAST} aria-label="Berikutnya" className={buttonClass("ghost", "medium", "h-11 w-11 rounded-full border-white/15 bg-white/10 px-0 text-text-white hover:border-accent-gold/65 hover:bg-white/20 disabled:opacity-35")}>
                <ArrowRightIcon size={18} />
              </button>
            </div>
          </div>
          <p className="sr-only" aria-live="polite">
            {`${index + 1} dari ${STOPS.length}: ${STOPS[index].name}`}
          </p>
        </div>
      )}

      {/* The map is taller than the hero and is cut at its edge, which shows once the page scrolls. */}
      {!open && (
        <div
          aria-hidden="true"
          className="hero-edge-fade pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-32 bg-[linear-gradient(180deg,transparent_0%,rgb(246_243_236_/_0.55)_45%,rgb(246_243_236_/_0.9)_75%,var(--color-paper)_100%)] lg:h-60"
        />
      )}

      <div
        className={`relative z-20 flex-wrap items-center justify-center gap-3 px-4 pb-6 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-6 lg:block lg:px-4 lg:pb-0 ${
          open ? "hidden lg:block" : "flex"
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-3 lg:mx-auto lg:w-full lg:max-w-[1120px] lg:justify-between">
          <div className="hero-wing-left lg:pointer-events-auto">
            <LotCard seen={seen} onOpen={() => openStop(LAST)} />
          </div>
        </div>
      </div>
    </section>
  );
}
