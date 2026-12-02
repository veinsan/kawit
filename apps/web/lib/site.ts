import type { Metadata } from "next";

// Vercel sets the production host at build and run time; elsewhere this is the local dev server.
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const OG_ALT = "Kawit: bukti kebun bebas deforestasi untuk lot kopi Eropa";

// A page's own openGraph replaces the root's, including the file-based image, so every page names it.
const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: OG_ALT };

/** Title, description, and the matching Open Graph and Twitter tags for a page. */
export function pageMetadata(title: string, description: string): Metadata {
  return {
    title,
    description,
    openGraph: { title, description, siteName: "Kawit", locale: "id_ID", type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE] },
  };
}
