"use client";
import { buttonClass } from "@/lib/ui";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className={buttonClass("primary")}
    >
      Cetak atau simpan PDF
    </button>
  );
}
