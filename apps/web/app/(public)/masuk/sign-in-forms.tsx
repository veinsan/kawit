"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { signInDemo } from "./actions";
import { DotParticleLoader, DotParticleWord } from "./dot-particle-cta";

const BURST_PARTICLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.14;
  const dist = i % 3 === 0 ? 78 : i % 2 === 0 ? 64 : 54;
  return {
    id: i,
    x: Math.round(Math.cos(angle) * dist),
    y: Math.round(Math.sin(angle) * dist),
    size: i % 3 === 0 ? 6 : i % 2 === 0 ? 4 : 5,
    tone: i % 4 === 0 ? "bg-accent-gold" : i % 2 === 0 ? "bg-accent-700" : "bg-accent-950",
    delay: (i % 4) * 0.02,
  };
});

const HALO_DOTS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return {
    id: i,
    cx: Math.round((68 + Math.cos(a) * 60) * 10) / 10,
    cy: Math.round((68 + Math.sin(a) * 60) * 10) / 10,
    r: i % 4 === 0 ? 2.2 : 1.4,
    gold: i % 4 === 0,
  };
});

type EditorialRoleId = "exporter" | "farmer" | "buyer";

const EDITORIAL_ROLES: {
  id: EditorialRoleId;
  label: string;
  subtitle: string;
  note: string;
  image: string;
  actionLabel: string;
}[] = [
  {
    id: "exporter",
    label: "Eksportir",
    subtitle: "Pengelola lot & verifikasi",
    note: "Review kebun yang ditandai, susun lot, dan buat dossier.",
    image: "/assets/role-exporter.webp",
    actionLabel: "Masuk sebagai Eksportir",
  },
  {
    id: "farmer",
    label: "Petani",
    subtitle: "Pemilik kebun kopi",
    note: "Lihat status kebun, kirim foto dari kebun, atur izin data.",
    image: "/assets/role-farmer.webp",
    actionLabel: "Masuk sebagai Petani",
  },
  {
    id: "buyer",
    label: "Pembeli",
    subtitle: "Roaster & pembeli Eropa",
    note: "Lihat asal-usul kopi dari QR di karung, tanpa masuk.",
    image: "/assets/role-buyer.webp",
    actionLabel: "Masuk sebagai Pembeli",
  },
];

const ROLES = [
  {
    role: "exporter",
    label: "Eksportir",
    subtitle: "Pengelola lot & verifikasi",
    note: "Review kebun yang ditandai, susun lot, dan buat dossier.",
    image: "/assets/role-exporter.webp",
  },
  {
    role: "farmer",
    label: "Petani",
    subtitle: "Pemilik kebun kopi",
    note: "Lihat status kebun, kirim foto dari kebun, atur izin data.",
    image: "/assets/role-farmer.webp",
  },
] as const;

const BUYER = {
  label: "Pembeli",
  subtitle: "Roaster & pembeli Eropa",
  note: "Lihat asal-usul kopi dari QR di karung, tanpa masuk.",
  image: "/assets/role-buyer.webp",
};

const EDITORIAL_TILE_BASE =
  "group relative flex flex-col items-center justify-center gap-4 rounded-3xl px-6 py-7 text-center outline-none transition-[transform,border-color,background-color,box-shadow,opacity] duration-250 ease-[var(--ease-out-expo)] focus-visible:ring-2 focus-visible:ring-accent-500";
const EDITORIAL_TILE_ACTIVE =
  "border-2 border-accent-950 bg-background-primary-default -translate-y-1.5 shadow-[0_28px_60px_-24px_rgba(4,20,15,0.22)]";
const EDITORIAL_TILE_IDLE =
  "border border-separator-border bg-background-secondary-default/45 opacity-85 hover:opacity-100 hover:-translate-y-0.5 hover:border-accent-700/35 hover:bg-background-primary-default hover:shadow-[0_16px_36px_-22px_rgba(4,20,15,0.14)]";
const EDITORIAL_CTA =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent-950 px-8 text-body-semibold text-text-white outline-none transition-[transform,background-color] duration-200 hover:bg-accent-900 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 disabled:opacity-60";
const FOOTER_ROW =
  "group flex min-h-[84px] w-full items-center gap-4 py-5 text-left outline-none transition-colors duration-200 hover:bg-white/[0.04] focus-visible:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-accent-gold disabled:opacity-60 sm:gap-6 sm:px-3";

const LIST_LIGHT =
  "group liquid glass flex w-full items-center gap-3 rounded-2xl p-2.5 pr-4 text-left outline-none transition-[transform,background-color,border-color] duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:border-accent-gold/40 hover:bg-background-primary-default/85 focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 active:brightness-95 disabled:opacity-60 sm:gap-4 sm:p-3 sm:pr-5";
const LIST_DARK =
  "group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-white/14 bg-white/[0.07] p-3 pr-4 text-left backdrop-blur-md outline-none transition-[transform,background-color,border-color,box-shadow] duration-250 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:border-accent-gold/65 hover:bg-white/[0.13] hover:shadow-[0_18px_36px_-18px_rgba(4,20,15,0.65)] focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-accent-950 active:scale-[0.99] disabled:opacity-60 sm:gap-4 sm:p-3.5 sm:pr-5";
const CARD =
  "group relative flex min-h-[136px] w-full flex-col items-start justify-between gap-4 overflow-hidden rounded-3xl border border-accent-700/14 bg-background-primary-default p-4 text-left shadow-[0_10px_28px_-16px_rgba(14,31,24,0.22)] outline-none transition-[transform,background-color,border-color,box-shadow] duration-250 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:border-accent-gold/70 hover:shadow-[0_20px_40px_-18px_rgba(4,20,15,0.32)] focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 active:scale-[0.99] disabled:opacity-60 sm:min-h-[208px] sm:p-5";

function Body({
  label,
  note,
  image,
  verb,
  grid,
  dark,
}: {
  label: string;
  note: string;
  image: string;
  verb: string;
  grid: boolean;
  dark: boolean;
}) {
  return grid ? (
    <>
      <span className="flex size-16 items-center justify-center rounded-2xl bg-accent-50/80 ring-1 ring-accent-700/10 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:scale-105">
        <Image src={image} alt="" width={72} height={72} className="size-13 object-contain" />
      </span>
      <span className="flex w-full items-end justify-between gap-2">
        <span className="flex flex-col gap-0.5">
          <span className="sr-only">{verb} </span>
          <span className="text-title-3-semibold text-text-primary">{label}</span>
          <span className="text-body-2-regular text-text-secondary">{note}</span>
        </span>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-50 text-accent-700 transition-[transform,background-color,color] duration-250 ease-[var(--ease-out-expo)] group-hover:translate-x-0.5 group-hover:bg-accent-700 group-hover:text-text-white">
          <ArrowRightIcon size={16} />
        </span>
      </span>
    </>
  ) : (
    <>
      <span
        className={`flex size-13 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:scale-105 sm:size-15 ${
          dark ? "bg-white/[0.08] ring-1 ring-white/12" : ""
        }`}
      >
        <Image src={image} alt="" width={64} height={64} className="size-11 shrink-0 object-contain sm:size-13" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`text-body-medium font-semibold ${dark ? "text-text-white" : "text-text-primary"}`}>
          {verb} {label}
        </span>
        <span className={`text-body-2-regular ${dark ? "text-text-white/70" : "text-text-secondary"}`}>{note}</span>
      </span>
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color] duration-250 ease-[var(--ease-out-expo)] group-hover:translate-x-0.5 ${
          dark
            ? "bg-white/10 text-text-white group-hover:bg-accent-gold group-hover:text-accent-950"
            : "text-accent-700"
        }`}
      >
        <ArrowRightIcon size={18} />
      </span>
    </>
  );
}

// One tap per role, no email or password: the demo accounts are fixed in supabase/seed.sql.
// The buyer has no account: the QR code opens a public page.
export function DemoButtons({
  layout = "list",
  tone = "light",
}: {
  layout?: "list" | "grid" | "editorial" | "footer";
  tone?: "light" | "dark";
}) {
  const [state, action, pending] = useActionState(signInDemo, null);
  const [activeRole, setActiveRole] = useState<string | null>(null);
  const [selected, setSelected] = useState<EditorialRoleId>("exporter");
  const [burstTick, setBurstTick] = useState(0);
  const [buyerPending, startBuyerTransition] = useTransition();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const editorial = layout === "editorial";
  const footer = layout === "footer";
  const grid = layout === "grid";
  const dark = (tone === "dark" && !grid && !editorial) || footer;
  const tile = grid ? CARD : dark ? LIST_DARK : LIST_LIGHT;
  const selectedRole = EDITORIAL_ROLES.find((r) => r.id === selected) ?? EDITORIAL_ROLES[0];
  const isEditorialLoading = selected === "buyer" ? buyerPending : pending && activeRole === selected;

  const handleSelect = (id: EditorialRoleId) => {
    setSelected(id);
    setBurstTick((t) => t + 1);
  };

  return (
    <form action={action} aria-busy={pending} className="flex flex-col gap-5">
      {footer ? (
        <div className="divide-y divide-white/12 border-y border-white/12">
          {ROLES.map((r, i) => {
            const loading = pending && activeRole === r.role;
            return (
              <button
                key={r.role}
                name="role"
                value={r.role}
                disabled={pending}
                onClick={() => setActiveRole(r.role)}
                className={FOOTER_ROW}
              >
                <span className="font-mono text-caption-1-regular tabular-nums text-white/40">0{i + 1}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-title-3-semibold text-text-white">
                    {loading ? `Memuat ${r.label}...` : `Masuk sebagai ${r.label}`}
                  </span>
                  <span className="text-body-2-regular text-white/65">
                    {loading ? "Menyiapkan akun demo..." : r.note}
                  </span>
                </span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition-[transform,background-color,color,border-color] duration-200 group-hover:translate-x-0.5 group-hover:border-white group-hover:bg-white group-hover:text-accent-950">
                  <ArrowRightIcon size={16} />
                </span>
              </button>
            );
          })}
          <Link href="/l/contoh" className={FOOTER_ROW}>
            <span className="font-mono text-caption-1-regular tabular-nums text-white/40">03</span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-title-3-semibold text-text-white">Lihat sebagai {BUYER.label}</span>
              <span className="text-body-2-regular text-white/65">{BUYER.note}</span>
            </span>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition-[transform,background-color,color,border-color] duration-200 group-hover:translate-x-0.5 group-hover:border-white group-hover:bg-white group-hover:text-accent-950">
              <ArrowRightIcon size={16} />
            </span>
          </Link>
        </div>
      ) : editorial ? (
        <>
          <div role="radiogroup" aria-label="Pilih peran demo" className="grid gap-5 sm:grid-cols-3">
            {EDITORIAL_ROLES.map((item) => {
              const isSelected = selected === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelect(item.id)}
                  className={`${EDITORIAL_TILE_BASE} ${isSelected ? EDITORIAL_TILE_ACTIVE : EDITORIAL_TILE_IDLE}`}
                >
                  {isSelected && (
                    <motion.span
                      aria-hidden="true"
                      initial={reducedMotion ? false : { scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 520, damping: 28 }}
                      className="absolute -top-3 left-1/2 flex size-6 -translate-x-1/2 items-center justify-center rounded-full bg-accent-950 text-text-white shadow-sm"
                    >
                      <CheckIcon size={13} />
                    </motion.span>
                  )}

                  <span className="relative flex size-32 items-center justify-center sm:size-36">
                    {/* Subtle dotted ring behind the selected icon */}
                    {isSelected && (
                      <motion.svg
                        aria-hidden="true"
                        viewBox="0 0 136 136"
                        initial={reducedMotion ? false : { scale: 0.86, opacity: 0 }}
                        animate={
                          reducedMotion
                            ? { scale: 1, opacity: 1 }
                            : { scale: 1, opacity: 1, rotate: 360 }
                        }
                        transition={{
                          scale: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
                          opacity: { duration: 0.25 },
                          rotate: { duration: 28, repeat: Infinity, ease: "linear" },
                        }}
                        className="pointer-events-none absolute inset-0 size-full"
                      >
                        {HALO_DOTS.map((dot) => (
                          <circle
                            key={dot.id}
                            cx={dot.cx}
                            cy={dot.cy}
                            r={dot.r}
                            className={dot.gold ? "fill-accent-gold/65" : "fill-accent-700/35"}
                          />
                        ))}
                      </motion.svg>
                    )}

                    {/* Radial dot-particle burst on click selection */}
                    {isSelected && !reducedMotion && burstTick > 0 && (
                      <AnimatePresence>
                        <span key={burstTick} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          {BURST_PARTICLES.map((p) => (
                            <motion.span
                              key={p.id}
                              initial={{ x: 0, y: 0, scale: 0.4, opacity: 0.95 }}
                              animate={{ x: p.x, y: p.y, scale: [0.6, 1.15, 0], opacity: [0.95, 0.9, 0] }}
                              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: p.delay }}
                              style={{ width: p.size, height: p.size }}
                              className={`absolute rounded-full ${p.tone}`}
                            />
                          ))}
                        </span>
                      </AnimatePresence>
                    )}

                    <Image
                      src={item.image}
                      alt=""
                      width={144}
                      height={144}
                      className={`relative z-10 size-28 object-contain transition-transform duration-300 ease-[var(--ease-out-expo)] sm:size-32 ${
                        isSelected ? "scale-105 -translate-y-1" : "group-hover:scale-105"
                      }`}
                    />
                  </span>

                  <span className="flex flex-col gap-0.5">
                    <span className={`text-title-2-semibold ${isSelected ? "text-accent-950" : "text-text-primary"}`}>
                      {item.label}
                    </span>
                    <span className="text-caption-1-regular text-text-secondary">{item.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <motion.p
            key={selected}
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-[24px] text-center text-body-2-regular text-text-secondary"
          >
            {selectedRole.note}
          </motion.p>

          <div className="flex justify-center">
            {selected === "buyer" ? (
              <button
                type="button"
                disabled={buyerPending}
                onClick={() => startBuyerTransition(() => router.push("/l/contoh"))}
                className={EDITORIAL_CTA}
              >
                {isEditorialLoading ? (
                  <DotParticleLoader label="Memuat" />
                ) : (
                  <>
                    <span>Masuk sebagai</span>
                    <DotParticleWord word={selectedRole.label} />
                    <ArrowRightIcon size={16} />
                  </>
                )}
              </button>
            ) : (
              <button
                type="submit"
                name="role"
                value={selected}
                disabled={pending}
                onClick={() => setActiveRole(selected)}
                className={EDITORIAL_CTA}
              >
                {isEditorialLoading ? (
                  <DotParticleLoader label="Memuat" />
                ) : (
                  <>
                    <span>Masuk sebagai</span>
                    <DotParticleWord word={selectedRole.label} />
                    <ArrowRightIcon size={16} />
                  </>
                )}
              </button>
            )}
          </div>
        </>
      ) : (
        <div className={grid ? "grid gap-3 sm:grid-cols-3" : "flex flex-col gap-3"}>
          {ROLES.map((r) => {
            const loading = pending && activeRole === r.role;
            return (
              <button
                key={r.role}
                name="role"
                value={r.role}
                disabled={pending}
                onClick={() => setActiveRole(r.role)}
                className={tile}
              >
                <Body
                  label={loading ? `Memuat ${r.label}...` : r.label}
                  note={loading ? "Menyiapkan akun demo..." : r.note}
                  image={r.image}
                  verb="Masuk sebagai"
                  grid={grid}
                  dark={dark}
                />
              </button>
            );
          })}
          <Link href="/l/contoh" className={tile}>
            <Body label={BUYER.label} note={BUYER.note} image={BUYER.image} verb="Lihat sebagai" grid={grid} dark={dark} />
          </Link>
        </div>
      )}
      {pending && (
        <p role="status" aria-live="polite" className={`text-center text-body-2-regular ${dark ? "text-text-white/80" : "text-text-secondary"}`}>
          Menyiapkan akun demo...
        </p>
      )}
      {state && (
        <p
          role="alert"
          className={`text-center text-body-2-semibold ${
            dark ? "rounded-xl border border-accent-gold/40 bg-white/10 px-3.5 py-2 text-text-white" : "text-text-primary"
          }`}
        >
          {state.error}
        </p>
      )}
    </form>
  );
}

// One tap from the landing to the demo exporter's dashboard, where the tour starts.
export function TryExporterButton({ className, children }: { className: string; children: React.ReactNode }) {
  const [state, action, pending] = useActionState(signInDemo, null);
  return (
    <form action={action} aria-busy={pending} className="contents">
      <input type="hidden" name="role" value="exporter" />
      <button disabled={pending} className={className}>
        {pending ? "Membuka demo..." : children}
      </button>
      {state?.error && (
        <p role="alert" className="basis-full text-right text-body-2-regular text-text-white">
          {state.error}
        </p>
      )}
    </form>
  );
}
