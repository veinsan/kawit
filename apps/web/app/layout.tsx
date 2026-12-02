import type { Metadata } from "next";
import { Noto_Sans_Sundanese, Plus_Jakarta_Sans } from "next/font/google";
import { pageMetadata, SITE_URL } from "@/lib/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
// Aksara is decorative only: logo, loading, empty states, dossier watermark.
const sundanese = Noto_Sans_Sundanese({ subsets: ["sundanese"], variable: "--font-sundanese" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata("Kawit", "Bukti kebun bebas deforestasi untuk lot kopi Eropa."),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${sundanese.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
