"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signInDemo, signInWithEmail } from "./actions";

const demoButton =
  "flex min-h-[48px] items-center justify-center rounded-md px-md font-semibold disabled:opacity-60";

export function DemoButtons() {
  const [state, action, pending] = useActionState(signInDemo, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <button name="role" value="exporter" disabled={pending} className={`${demoButton} bg-primary text-on-primary hover:bg-primary-hover`}>
        Masuk sebagai Eksportir
      </button>
      <button name="role" value="farmer" disabled={pending} className={`${demoButton} border border-primary bg-surface text-primary hover:bg-primary-soft`}>
        Masuk sebagai Petani
      </button>
      {/* The buyer has no account: the QR code opens a public page. */}
      <Link href="/l/contoh" className={`${demoButton} border border-primary bg-surface text-primary hover:bg-primary-soft`}>
        Lihat sebagai Pembeli
      </Link>
      {state && <p role="alert" className="text-small font-semibold text-ink">{state.error}</p>}
    </form>
  );
}

export function EmailForm() {
  const [state, action, pending] = useActionState(signInWithEmail, null);
  const [email, setEmail] = useState("");
  const input = "min-h-[44px] rounded-md border border-border bg-surface px-sm";
  return (
    <form action={action} className="flex flex-col gap-sm">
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
          className={input}
        />
      </label>
      <label className="flex flex-col gap-xs text-small font-medium">
        Kata sandi
        <input name="password" type="password" autoComplete="current-password" required className={input} />
      </label>
      <button disabled={pending} className={`${demoButton} bg-primary text-on-primary hover:bg-primary-hover`}>
        {pending ? "Memproses..." : "Masuk"}
      </button>
      {state && <p role="alert" className="text-small font-semibold text-ink">{state.error}</p>}
    </form>
  );
}
