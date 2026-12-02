import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-md p-md py-xl">
      <Logo />
      <h1 className="text-h1">Halaman tidak ditemukan</h1>
      <p className="text-muted">Alamat ini tidak ada di Kawit. Mungkin tautannya salah ketik atau halamannya sudah dipindah.</p>
      <div className="flex flex-wrap gap-sm">
        <Link href="/" className="inline-flex min-h-[44px] items-center rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover">
          Ke beranda
        </Link>
        <Link href="/masuk" className="inline-flex min-h-[44px] items-center rounded-md border border-primary px-md font-semibold text-primary hover:bg-primary-soft">
          Masuk ke demo
        </Link>
      </div>
    </main>
  );
}
