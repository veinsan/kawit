import { expect, test } from "@playwright/test";
import { watchCsp } from "./csp";

// Read-only: safe against the hosted app (E2E_BASE_URL). Every demo entry point a judge
// can open renders without an error.

test("landing and methodology pages explain the product", async ({ page }) => {
  const cspClean = await watchCsp(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Setiap biji punya asal-usulnya." })).toBeVisible();
  await page.getByRole("link", { name: "Metodologi", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Metodologi" })).toBeVisible();
  await expect(page.getByText(/11 dari 11/)).toBeVisible();
  cspClean();
});

test("demo exporter sees the command center, map, review queue, and lots", async ({ page }) => {
  const cspClean = await watchCsp(page);
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Masuk sebagai Eksportir" }).click();
  await expect(page).toHaveURL(/\/eksportir$/);
  await expect(page.getByText("Kebun terpetakan")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Kebun perlu review/ })).toBeVisible();
  // The logo in the rail goes back to the landing page.
  await expect(page.getByRole("link", { name: "Kawit, kembali ke beranda" })).toHaveAttribute("href", "/");

  // The command center also links to the map, so go through the rail.
  const nav = page.getByRole("navigation", { name: "Navigasi eksportir" });
  await nav.getByRole("link", { name: "Peta Risiko", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Peta Risiko" })).toBeVisible();
  await nav.getByRole("link", { name: "Review", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Review" })).toBeVisible();
  await nav.getByRole("link", { name: "Lot", exact: true }).click();
  await expect(page.getByText("Alur setoran musim ini")).toBeVisible();
  cspClean();
});

test("one tap from the landing opens the demo exporter's dashboard with the tour", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Coba sebagai eksportir" }).click();
  await expect(page).toHaveURL(/\/eksportir$/);
  await expect(page.getByRole("heading", { name: "Tur demo" })).toBeVisible();
});

test("the demo tour switches to the farmer view and back without signing out", async ({ page }) => {
  const cspClean = await watchCsp(page);
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Masuk sebagai Eksportir" }).click();
  await expect(page).toHaveURL(/\/eksportir$/);
  await expect(page.getByRole("heading", { name: "Tur demo" })).toBeVisible();
  await page.getByRole("button", { name: "Kirim foto sebagai petani" }).click();
  await expect(page).toHaveURL(/\/petani\/pesan$/);
  await expect(page.getByRole("heading", { name: "Pesan" })).toBeVisible();
  await page.getByRole("button", { name: "Kembali ke eksportir" }).click();
  await expect(page).toHaveURL(/\/eksportir\/review\/d0000000-0000-0000-0000-0000000000c2$/);
  await expect(page.getByRole("heading", { name: "Kebun Leuweung Malabar" })).toBeVisible();
  cspClean();
});

test("demo farmer sees plot cards on a phone", async ({ page }) => {
  const cspClean = await watchCsp(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Masuk sebagai Petani" }).click();
  await expect(page).toHaveURL(/\/petani\/kebunku$/);
  await expect(page.getByRole("link", { name: "Saya sedang di kebun" }).first()).toBeVisible();
  for (const tab of ["Setoran", "Izin Data", "Pesan"]) {
    await page.getByRole("link", { name: tab, exact: true }).click();
    await expect(page.getByRole("heading", { name: tab })).toBeVisible();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  cspClean();
});
