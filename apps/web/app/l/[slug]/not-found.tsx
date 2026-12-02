import { Logo } from "@/components/logo";

export default function LotNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-4 p-4">
      <Logo />
      <h1 className="text-title-1-semibold">Lot tidak ditemukan</h1>
      <p className="text-text-secondary">Kode QR ini tidak terhubung ke lot mana pun. Periksa label karung atau hubungi eksportir.</p>
    </main>
  );
}
