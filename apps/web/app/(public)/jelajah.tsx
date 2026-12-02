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
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "@/components/icons";
import { STATUS_STYLES, StatusBadge, StatusIcon, type PlotStatus } from "@/components/status-badge";
import { rubberBand, swipeTarget } from "@/lib/carousel";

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
    image: "/assets/diorama-hijau.webp",
    alt: "Diorama kebun kopi terbuka dengan pondok petani",
    x: "35%",
    y: "60%",
    seen: "Bukan hutan pada 2020, dan tidak ada tutupan pohon yang hilang sesudahnya.",
    action: "Kawit langsung memberi status HIJAU. Setorannya boleh masuk lot Eropa.",
    outcome: "Masuk lot Eropa",
  },
  {
    name: "Kebun Pasir Jambu",
    area: "Ibun",
    status: "KUNING",
    image: "/assets/diorama-kuning.webp",
    alt: "Diorama kebun kopi di bawah tajuk pohon naungan yang rapat",
    x: "26%",
    y: "41%",
    seen: "Tajuk pohon naungan di atas kopi terbaca sebagai hutan 2020.",
    action: "Kawit tidak langsung menolak. Petani diminta foto kebun dengan GPS, lalu reviewer memutuskan.",
    outcome: "Masuk setelah bukti diterima",
  },
  {
    name: "Kebun Leuweung Malabar",
    area: "Pangalengan",
    status: "BIRU",
    image: "/assets/diorama-biru.webp",
    alt: "Diorama kopi agroforestri di dalam kawasan hutan dengan patok batas",
    x: "42%",
    y: "24%",
    seen: "Kebun berada di kawasan hutan negara milik Perhutani.",
    action: "Jalur BIRU: bukti kerja sama LMDH atau izin perhutanan sosial, lalu keputusan reviewer tercatat di log audit.",
    outcome: "Masuk setelah bukti LMDH",
  },
  {
    name: "Kebun Cikembang",
    area: "Kertasari",
    status: "MERAH",
    image: "/assets/diorama-merah.webp",
    alt: "Diorama lahan dengan separuh hutan dan separuh bekas tebangan",
    x: "73%",
    y: "70%",
    seen: "Tutupan pohon hilang pada 2022, setelah batas EUDR 31 Desember 2020.",
    action: "Setorannya ditolak dari lot Eropa dan dialihkan ke lot reguler. Petani tetap bisa menjual.",
    outcome: "Lot reguler",
  },
  {
    name: "Lot EU-2026-01",
    area: "Gudang eksportir",
    status: null,
    image: "/assets/diorama-lot.webp",
    alt: "Diorama gudang eksportir dengan tumpukan karung kopi dan kontainer",
    x: "44%",
    y: "73%",
    seen: "Lot Eropa hanya menerima setoran dari kebun yang lolos.",
    action: "Satu klik menghasilkan GeoJSON format TRACES dan dossier siap cetak untuk importir.",
    outcome: "",
  },
];

const LAST = STOPS.length - 1;
const PLOTS = STOPS.slice(0, LAST);
const DIVE_MS = 340;
// Feathers the generated images into the section's mint ground.
const FEATHER = "[mask-image:radial-gradient(ellipse_at_center,black_60%,transparent_77%)]";

function Pin({ stop, i, seen, onOpen, pinRef }: {
  stop: Stop;
  i: number;
  seen: boolean;
  onOpen: () => void;
  pinRef: (el: HTMLButtonElement | null) => void;
}) {
  const style = stop.status ? STATUS_STYLES[stop.status] : null;
  return (
    <button
      ref={pinRef}
      type="button"
      onClick={onOpen}
      aria-label={stop.status ? `Lihat ${stop.name}, status ${stop.status}` : `Lihat ${stop.name}`}
      className="animate-condense group absolute flex -translate-x-[18px] -translate-y-1/2 items-center gap-xs"
      style={{ left: stop.x, top: stop.y, "--i": i } as CSSProperties}
    >
      <span
        className={`liquid glass flex size-9 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110 group-active:scale-[0.97] ${
          style ? style.text : "text-primary"
        }`}
      >
        {stop.status ? <StatusIcon status={stop.status} size={18} /> : <span className="size-2.5 rounded-full bg-current" />}
      </span>
      <span className="liquid glass-strong hidden items-center gap-xs rounded-full px-sm py-[3px] text-small font-semibold whitespace-nowrap text-ink transition-transform duration-200 group-hover:translate-x-0.5 md:flex">
        {stop.name}
        {seen && (
          <span className="text-primary" aria-hidden="true">
            <CheckIcon size={14} />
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
      className="liquid glass-strong flex items-center gap-sm rounded-lg p-sm pr-md text-left transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
    >
      <Image src="/assets/step-dossier.webp" alt="" width={48} height={48} className="size-12" />
      <span className="flex flex-col gap-[6px]">
        <span className="text-small font-semibold text-ink">Lot EU-2026-01</span>
        <span className="text-small text-muted">
          {seen.length} dari {PLOTS.length} kebun diperiksa
        </span>
        <span className="flex gap-[3px]" aria-hidden="true">
          {PLOTS.map((p, i) => (
            <span
              key={p.name}
              className={`h-1.5 w-6 rounded-full transition-colors duration-300 ${
                seen.includes(i) && p.status ? `${STATUS_STYLES[p.status].text} bg-current` : "bg-border"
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
      className="grid h-full w-full shrink-0 items-center gap-lg px-md pt-[136px] pb-[132px] lg:grid-cols-[1.2fr_1fr] lg:gap-xl lg:px-2xl"
    >
      <div className="relative mx-auto w-full max-w-[760px]">
        <Image src={stop.image} alt={stop.alt} width={1200} height={800} loading="eager" draggable={false} className={`h-auto w-full select-none ${FEATHER}`} />
        {stop.status === "KUNING" && (
          <figure className="absolute top-[6%] right-[8%] flex flex-col items-center">
            <div className="liquid glass rounded-full p-[6px]">
              <div className="relative size-[96px] overflow-hidden rounded-full sm:size-[120px]">
                <Image src="/assets/lens-satellite.webp" alt="Citra satelit ilustrasi: tajuk pohon naungan menutupi kopi sehingga terbaca hutan" fill sizes="120px" className="scale-110 object-cover" />
              </div>
            </div>
            <figcaption className="glass-strong -mt-sm rounded-full px-sm py-[2px] text-small font-semibold text-ink">
              Satelit: hutan? <span className="font-normal text-muted">· Ilustrasi</span>
            </figcaption>
          </figure>
        )}
      </div>
      <div className="flex flex-col gap-md">
        <h2 className="font-display text-display font-semibold uppercase">{stop.name}</h2>
        <p className="-mt-sm text-muted">{stop.area} · Data contoh</p>
        {stop.status && (
          <div>
            <StatusBadge status={stop.status} />
          </div>
        )}
        <dl className="flex flex-col gap-sm">
          <div className="glass rounded-md p-sm">
            <dt className="text-small font-semibold text-muted">{stop.status ? "Yang dibaca satelit" : "Aturan lot"}</dt>
            <dd>{stop.seen}</dd>
          </div>
          <div className="glass rounded-md p-sm">
            <dt className="text-small font-semibold text-muted">Yang dilakukan Kawit</dt>
            <dd>{stop.action}</dd>
          </div>
        </dl>
        {!stop.status && (
          <>
            <ul className="flex flex-col gap-xs">
              {PLOTS.map((p) => (
                <li key={p.name} className="flex items-center justify-between gap-sm text-small">
                  <span className="flex items-center gap-sm">
                    {p.status && <StatusBadge status={p.status} />} {p.name}
                  </span>
                  <span className="text-muted">{p.outcome}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-sm">
              <a href="#demo" className="btn btn-primary">
                Coba sebagai eksportir <ArrowRightIcon size={18} />
              </a>
              <Link href="/l/contoh" className="btn btn-secondary">
                Lihat halaman pembeli
              </Link>
            </div>
          </>
        )}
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
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const carousel = useRef<HTMLDivElement>(null);
  const parallax = useRef<HTMLDivElement>(null);
  const pointer = useRef({ id: -1, x: 0, prevX: 0, prevT: 0, velocity: 0, moved: false });

  function go(i: number) {
    const next = Math.max(0, Math.min(LAST, i));
    setIndex(next);
    if (next < LAST) setSeen((s) => (s.includes(next) ? s : [...s, next]));
  }

  function openStop(i: number) {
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

  function onMapPointerMove(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    parallax.current?.style.setProperty("--px", String((e.clientX - box.left) / box.width - 0.5));
    parallax.current?.style.setProperty("--py", String((e.clientY - box.top) / box.height - 0.5));
  }

  const focus = STOPS[diving ?? index];

  return (
    <section
      aria-labelledby="hero-title"
      onKeyDown={onKeyDown}
      className="relative isolate flex min-h-[640px] flex-col lg:min-h-[760px] overflow-hidden bg-[linear-gradient(180deg,var(--color-mist)_0%,#DCF0E8_55%,var(--color-background)_100%)] lg:h-[min(100svh,980px)]"
    >
      {/* Clouds part once on load. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        <span className="absolute top-[10%] -left-[15%] h-[90%] w-[75%] -translate-x-[75%] rounded-full bg-surface/90 opacity-0 blur-3xl [animation:part-left_1700ms_var(--ease-out-expo)_200ms_both]" />
        <span className="absolute top-[5%] -right-[15%] h-[95%] w-[75%] translate-x-[75%] rounded-full bg-surface/90 opacity-0 blur-3xl [animation:part-right_1700ms_var(--ease-out-expo)_200ms_both]" />
      </div>

      {!open && (
        <div className="relative flex flex-1 flex-col items-center px-md pt-[116px] sm:pt-[128px]">
          <h1 id="hero-title" className="animate-rise text-center font-display text-title font-semibold text-ink">
            Setiap biji punya asal-usulnya.
          </h1>
          <p className="animate-rise mt-sm max-w-[60ch] text-center text-lead text-ink/80 [--i:1]">
            Kawit membantu eksportir kopi kecil di Kabupaten Bandung membuktikan setiap kebun di balik lot Eropa bebas deforestasi.
            Pilih kebun di peta untuk melihat caranya.
          </p>
          <div className="animate-rise mt-md flex flex-wrap justify-center gap-sm [--i:2]">
            <Link href="/masuk" className="btn btn-primary [--btn-h:48px] px-lg">
              Masuk <ArrowRightIcon size={18} />
            </Link>
            <button type="button" onClick={() => openStop(0)} className="btn btn-secondary [--btn-h:48px] px-lg">
              Mulai jelajah
            </button>
          </div>

          <div
            onPointerMove={onMapPointerMove}
            className="relative mt-sm aspect-[16/9] w-[min(140%,1120px,calc((100svh_-_390px)*1.7778))] min-w-[480px] max-sm:mt-md"
            style={
              diving !== null
                ? { transformOrigin: `${focus.x} ${focus.y}`, transform: "scale(1.7)", opacity: 0, filter: "blur(6px)", transition: `transform ${DIVE_MS}ms ease-in, opacity ${DIVE_MS}ms ease-in, filter ${DIVE_MS}ms ease-in` }
                : returned
                  ? { transformOrigin: `${focus.x} ${focus.y}`, animation: "map-return 520ms var(--ease-out-expo) both" }
                  : undefined
            }
          >
            <div ref={parallax} className="parallax absolute inset-0">
              <Image
                src="/assets/jelajah-map.webp"
                alt="Peta ilustrasi dataran tinggi Kabupaten Bandung: gunung, kebun kopi bernaungan, danau, dan desa"
                fill
                priority
                draggable={false}
                sizes="(min-width: 1120px) 1120px, 100vw"
                className={`animate-unveil object-contain select-none ${FEATHER}`}
              />
              {STOPS.map((stop, i) => (
                <Pin
                  key={stop.name}
                  stop={stop}
                  i={i}
                  seen={seen.includes(i)}
                  onOpen={() => openStop(i)}
                  pinRef={(el) => {
                    pins.current[i] = el;
                  }}
                />
              ))}
            </div>
          </div>
          <p className="mt-xs text-center text-small text-muted">Ilustrasi · Data contoh · Ketuk pin untuk melihat kebun</p>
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

          <button type="button" onClick={backToMap} className="btn btn-secondary absolute top-[92px] left-md z-10 sm:top-[104px]">
            <ArrowLeftIcon size={18} /> Peta kebun
          </button>

          <div className="liquid glass-strong absolute bottom-lg left-1/2 z-10 flex -translate-x-1/2 items-center gap-xs rounded-full p-xs">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Sebelumnya" className="btn btn-ghost [--btn-h:44px] w-11 px-0">
              <ArrowLeftIcon size={18} />
            </button>
            {STOPS.map((stop, i) => (
              <button
                key={stop.name}
                type="button"
                onClick={() => go(i)}
                aria-label={stop.name}
                aria-current={i === index ? "step" : undefined}
                className="flex size-6 items-center justify-center"
              >
                <span
                  className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${
                    i === index ? "w-5 bg-primary" : "w-2 bg-ink/25"
                  }`}
                />
              </button>
            ))}
            <button type="button" onClick={() => go(index + 1)} disabled={index === LAST} aria-label="Berikutnya" className="btn btn-ghost [--btn-h:44px] w-11 px-0">
              <ArrowRightIcon size={18} />
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            {`${index + 1} dari ${STOPS.length}: ${STOPS[index].name}`}
          </p>
        </div>
      )}

      <div className="z-10 flex justify-center px-md pb-lg lg:absolute lg:bottom-lg lg:left-md lg:p-0">
        <LotCard seen={seen} onOpen={() => openStop(LAST)} />
      </div>
    </section>
  );
}
