"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="min-h-[40px] rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover"
    >
      Cetak atau simpan PDF
    </button>
  );
}
