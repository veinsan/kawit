import { Logo } from "@/components/logo";

export default function LotNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-md p-md">
      <Logo />
      <h1 className="text-h1">Lot tidak ditemukan</h1>
      <p className="text-muted">Kode QR ini tidak terhubung ke lot mana pun. Periksa label karung atau hubungi eksportir.</p>
    </main>
  );
}
