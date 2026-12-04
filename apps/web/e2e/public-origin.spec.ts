import { expect, test } from "@playwright/test";

// L-04: the QR page is public, so it must show origin and verification without personal data.
// Ade Gunawan and Ade Hermawan deliver into EU-2026-01 in the deterministic demo seed.
test.use({ viewport: { width: 360, height: 800 } });

test("public origin page shows the lot without names, phones, or coordinates", async ({ page }) => {
  await page.goto("/l/contoh");
  await expect(page.getByRole("heading", { name: "Lot EU-2026-01" })).toBeVisible();
  await expect(page.getByText(/\d+ dari \d+ kebun terverifikasi/)).toBeVisible();
  // What a buyer asks for: the coffee and who sells it.
  await expect(page.getByRole("heading", { name: "Profil kopi" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Hubungi penjual" })).toHaveAttribute("href", /^mailto:/);
  await expect(page.getByText("Kecamatan Pangalengan:")).toBeVisible();

  // Everything the browser received, including the streamed payload, not only the visible text.
  const html = await page.content();
  for (const name of ["Ade Gunawan", "Ade Hermawan", "Pak Asep"]) expect(html).not.toContain(name);
  // SVG path data (icons, in the markup and in the streamed payload) is drawing geometry, and inline styles
  // carry scroll values like --scroll-progress: 0.00000; neither is a location.
  const withoutPaths = html.replace(/ d="[^"]*"/g, "").replace(/\\"d\\":\\"[^"\\]*\\"/g, "").replace(/ style="[^"]*"/g, "");
  expect(withoutPaths).not.toMatch(/-?1?\d{1,2}\.\d{5,}/); // six-decimal coordinates
  expect(html).not.toMatch(/\b62\d{8,}\b/); // Indonesian phone numbers
  expect(html).not.toMatch(/"(geom|lat|lon|coordinates)"/);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

// The page streams, so the status line is already sent when the API answers 404;
// the not-found boundary replaces the content instead.
test("an unknown slug shows the not-found page", async ({ page }) => {
  await page.goto("/l/tidak-ada");
  await expect(page.getByRole("heading", { name: "Lot tidak ditemukan" })).toBeVisible();
});
