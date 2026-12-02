import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/lib/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-4 p-4 py-10">
      <Logo />
      <h1 className="text-title-1-semibold">Halaman tidak ditemukan</h1>
      <p className="text-text-secondary">Alamat ini tidak ada di Kawit. Mungkin tautannya salah ketik atau halamannya sudah dipindah.</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/" className={buttonClass("primary")}>
          Ke beranda
        </Link>
        <Link href="/masuk" className="inline-flex min-h-[44px] items-center rounded-3xl border border-accent-600 px-4 font-semibold text-accent-700 hover:bg-accent-50">
          Masuk ke demo
        </Link>
      </div>
    </main>
  );
}
