import { signOut } from "@/app/(public)/masuk/actions";

export default function IzinPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-sm">
        <h1 className="text-farmer-title">Izin Data</h1>
        <p className="text-muted">Atur eksportir yang boleh melihat data kebun.</p>
      </div>
      <form action={signOut}>
        <button className="min-h-[56px] w-full rounded-lg border border-primary bg-surface font-semibold text-primary">
          Keluar
        </button>
      </form>
    </section>
  );
}
