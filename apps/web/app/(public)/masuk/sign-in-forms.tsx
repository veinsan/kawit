"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { signInDemo, signInWithEmail } from "./actions";

const ROLES = [
  { role: "exporter", label: "Eksportir", note: "Peta risiko, review, lot, dossier", image: "/assets/role-exporter.webp" },
  { role: "farmer", label: "Petani", note: "Status kebun, setoran, izin data", image: "/assets/role-farmer.webp" },
] as const;

const tile =
  "group liquid glass flex w-full items-center gap-md rounded-lg p-sm pr-md text-left transition-[transform,box-shadow,background-color] duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:bg-surface/85 disabled:opacity-60";

function TileBody({ label, note, image, verb }: { label: string; note: string; image: string; verb: string }) {
  return (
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

// One-tap demo roles. The buyer has no account: the QR code opens a public page.
export function DemoButtons() {
  const [state, action, pending] = useActionState(signInDemo, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      {ROLES.map((r) => (
        <button key={r.role} name="role" value={r.role} disabled={pending} className={tile}>
          <TileBody label={r.label} note={r.note} image={r.image} verb="Masuk sebagai" />
        </button>
      ))}
      <Link href="/l/contoh" className={tile}>
        <TileBody label="Pembeli" note="Halaman asal kopi dari QR karung" image="/assets/role-buyer.webp" verb="Lihat sebagai" />
      </Link>
      {pending && <p role="status" className="text-small text-muted">Menyiapkan akun demo...</p>}
      {state && <p role="alert" className="text-small font-semibold text-ink">{state.error}</p>}
    </form>
  );
}

export function EmailForm() {
  const [state, action, pending] = useActionState(signInWithEmail, null);
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="flex flex-col gap-md">
      <label className="flex flex-col gap-xs text-small font-medium">
        Email
        {/* Controlled, so React's reset after a failed attempt keeps the typed email. */}
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="field text-body"
        />
      </label>
      <label className="flex flex-col gap-xs text-small font-medium">
        Kata sandi
        <input name="password" type="password" autoComplete="current-password" required className="field text-body" />
      </label>
      <button disabled={pending} className="btn btn-primary">
        {pending ? "Memproses..." : "Masuk"}
      </button>
      {state && <p role="alert" className="text-small font-semibold text-ink">{state.error}</p>}
    </form>
  );
}
