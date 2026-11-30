import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kawit",
  description: "Bukti kebun bebas deforestasi untuk lot kopi Eropa.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
