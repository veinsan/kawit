"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { signInDemo } from "./actions";

const ROLES = [
  { role: "exporter", label: "Eksportir", note: "Review kebun yang ditandai, susun lot, dan buat dossier", image: "/assets/role-exporter.webp" },
  { role: "farmer", label: "Petani", note: "Lihat status kebun, kirim foto dari kebun, atur izin data", image: "/assets/role-farmer.webp" },
] as const;

const BUYER = { label: "Pembeli", note: "Lihat asal-usul kopi dari QR di karung, tanpa masuk", image: "/assets/role-buyer.webp" };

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
export function DemoButtons({ layout = "list", tone = "light" }: { layout?: "list" | "grid"; tone?: "light" | "dark" }) {
  const [state, action, pending] = useActionState(signInDemo, null);
  const [activeRole, setActiveRole] = useState<string | null>(null);
  const grid = layout === "grid";
  const dark = tone === "dark" && !grid;
  const tile = grid ? CARD : dark ? LIST_DARK : LIST_LIGHT;
  return (
    <form action={action} aria-busy={pending} className="flex flex-col gap-3">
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
      {pending && (
        <p role="status" aria-live="polite" className={`text-body-2-regular ${dark ? "text-text-white/80" : "text-text-secondary"}`}>
          Menyiapkan akun demo...
        </p>
      )}
      {state && (
        <p
          role="alert"
          className={`text-body-2-semibold ${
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
