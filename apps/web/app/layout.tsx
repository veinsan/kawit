import type { Metadata } from "next";
import localFont from "next/font/local";
import { Newsreader, Noto_Sans_Sundanese } from "next/font/google";
import { ScrollExperience } from "@/components/scroll-experience";
import { pageMetadata, SITE_URL } from "@/lib/site";
import "./globals.css";

// Allo by Josh Puckett (SIL OFL 1.1, app/fonts/Allo-OFL.txt): variable wght 100-900 and opsz 9-32,
// the Friendly cut subset to Latin.
const allo = localFont({
  src: "./fonts/AlloVariable-latin.woff2",
  variable: "--font-allo",
  weight: "100 900",
  display: "swap",
});
// Aksara is decorative only: logo, loading, empty states, dossier watermark.
const sundanese = Noto_Sans_Sundanese({ subsets: ["sundanese"], variable: "--font-sundanese" });
// Newsreader (SIL OFL): the serif for page titles and public headlines, so a screen reads as a page, not a panel.
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", axes: ["opsz"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata("Kawit", "Bukti kebun bebas deforestasi untuk lot kopi Eropa."),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the splash script marks <html> before React hydrates (components/kawit-splash.tsx).
    <html lang="id" suppressHydrationWarning className={`${allo.variable} ${sundanese.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:border focus:border-accent-gold focus:bg-accent-950 focus:px-4 focus:py-2 focus:text-body-2-semibold focus:text-text-white focus:shadow-lg focus:outline-none"
        >
          Langsung ke konten
        </a>
        {children}
        <ScrollExperience />
      </body>
    </html>
  );
}
