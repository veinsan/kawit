"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/lib/ui";
import { cx } from "@/utils/cx";

export type AddItem = { key: string; label: string; title: string; content: ReactNode };

// One "Tambah" button for a page whose main job is showing data: the forms stay out of sight until
// someone picks what to add, then open in a dialog (progressive disclosure).
export function AddMenu({ items, label = "Tambah" }: { items: AddItem[]; label?: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState<AddItem | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !wrap.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal();
  }, [active]);

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
        className={buttonClass("primary")}
      >
        <PlusIcon size={16} /> {label}
      </button>
      {menuOpen && (
        <ul role="menu" className="absolute right-0 z-40 mt-2 flex min-w-56 flex-col rounded-2xl border border-separator-border bg-background-primary-default p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
          {items.map((item) => (
            <li key={item.key} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setActive(item);
                }}
                className="w-full rounded-xl px-3 py-2 text-left text-body-medium outline-none transition-colors duration-150 hover:bg-neutral-100 focus-visible:bg-neutral-100"
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="add-dialog-title"
        onClose={() => setActive(null)}
        onClick={(e) => {
          // A click on the backdrop lands on the dialog itself.
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        className="m-auto w-[min(560px,calc(100vw-32px))] rounded-3xl border border-separator-border bg-background-primary-default p-0 text-text-primary shadow-[0_24px_64px_rgba(0,0,0,0.18)] backdrop:bg-neutral-950/40"
      >
        {active && (
          <div className="flex max-h-[85dvh] flex-col gap-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 id="add-dialog-title" className="text-title-3-semibold">
                {active.title}
              </h2>
              <button type="button" onClick={() => dialog.current?.close()} className={cx(buttonClass("secondary", "small"))}>
                Tutup
              </button>
            </div>
            {active.content}
          </div>
        )}
      </dialog>
    </div>
  );
}
