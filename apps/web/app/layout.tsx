import type { Metadata } from "next";
import { Funnel_Display, Noto_Sans_Sundanese, Plus_Jakarta_Sans } from "next/font/google";
import { pageMetadata, SITE_URL } from "@/lib/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
// Display voice for headings on public pages and page titles.
const funnel = Funnel_Display({ subsets: ["latin"], variable: "--font-funnel", weight: ["500", "600", "700"] });
// Aksara is decorative only: logo, loading, empty states, dossier watermark.
const sundanese = Noto_Sans_Sundanese({ subsets: ["sundanese"], variable: "--font-sundanese" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata("Kawit", "Bukti kebun bebas deforestasi untuk lot kopi Eropa."),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${funnel.variable} ${sundanese.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
