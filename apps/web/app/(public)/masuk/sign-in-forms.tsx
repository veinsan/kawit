"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { signInDemo } from "./actions";

const ROLES = [
  { role: "exporter", label: "Eksportir", note: "Peta risiko, review, lot, dossier", image: "/assets/role-exporter.webp" },
  { role: "farmer", label: "Petani", note: "Status kebun, setoran, izin data", image: "/assets/role-farmer.webp" },
] as const;

const BUYER = { label: "Pembeli", note: "Halaman asal kopi dari QR karung", image: "/assets/role-buyer.webp" };

const LIST =
  "group liquid glass flex w-full items-center gap-md rounded-lg p-sm pr-md text-left transition-[transform,background-color] duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:bg-surface/85 active:scale-[0.97] disabled:opacity-60";
const CARD =
  "group liquid glass flex min-h-[188px] w-full flex-col items-start justify-between gap-sm rounded-xl p-md text-left transition-[transform,background-color] duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:bg-surface/90 active:scale-[0.97] disabled:opacity-60";

function Body({ label, note, image, verb, grid }: { label: string; note: string; image: string; verb: string; grid: boolean }) {
  return grid ? (
    <>
      <Image src={image} alt="" width={72} height={72} className="size-[72px] -ml-xs" />
      <span className="flex w-full items-end justify-between gap-sm">
        <span className="flex flex-col">
          <span className="sr-only">{verb} </span>
          <span className="font-display text-h1 font-semibold text-ink">{label}</span>
          <span className="text-small text-muted">{note}</span>
        </span>
        <span className="text-primary transition-transform duration-200 group-hover:translate-x-0.5">
          <ArrowRightIcon />
        </span>
      </span>
    </>
  ) : (
    <>
      <Image src={image} alt="" width={64} height={64} className="size-16 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold text-ink">
          {verb} {label}
        </span>
        <span className="text-small text-muted">{note}</span>
      </span>
      <span className="text-primary transition-transform duration-200 group-hover:translate-x-0.5">
        <ArrowRightIcon />
      </span>
    </>
  );
}

// One tap per role, no email or password: the demo accounts are fixed in supabase/seed.sql.
// The buyer has no account: the QR code opens a public page.
export function DemoButtons({ layout = "list" }: { layout?: "list" | "grid" }) {
  const [state, action, pending] = useActionState(signInDemo, null);
  const grid = layout === "grid";
  const tile = grid ? CARD : LIST;
  return (
    <form action={action} className="flex flex-col gap-sm">
      <div className={grid ? "grid gap-sm sm:grid-cols-3" : "flex flex-col gap-sm"}>
        {ROLES.map((r) => (
          <button key={r.role} name="role" value={r.role} disabled={pending} className={tile}>
            <Body label={r.label} note={r.note} image={r.image} verb="Masuk sebagai" grid={grid} />
          </button>
        ))}
        <Link href="/l/contoh" className={tile}>
          <Body label={BUYER.label} note={BUYER.note} image={BUYER.image} verb="Lihat sebagai" grid={grid} />
        </Link>
      </div>
      {pending && <p role="status" className="text-small text-muted">Menyiapkan akun demo...</p>}
      {state && <p role="alert" className="text-small font-semibold text-ink">{state.error}</p>}
    </form>
  );
}
