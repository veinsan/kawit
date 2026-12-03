import { cx } from "@/utils/cx";

/** Four-petal Sundanese Batik Kawung emblem. Decorative only (Kawung Gold, aria-hidden). */
export function KawungMark({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cx("shrink-0 text-accent-gold", className)}
    >
      <path
        d="M12 2.5C14.2 5.2 14.2 8.8 12 11.5C9.8 8.8 9.8 5.2 12 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12 12.5C14.2 15.2 14.2 18.8 12 21.5C9.8 18.8 9.8 15.2 12 12.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M2.5 12C5.2 9.8 8.8 9.8 11.5 12C8.8 14.2 5.2 14.2 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 12C15.2 9.8 18.8 9.8 21.5 12C18.8 14.2 15.2 14.2 12.5 12Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

/** Quiet Priangan horizontal divider with a centered Kawung emblem. Decorative only. */
export function KawungDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cx("flex items-center gap-3", className)}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-accent-gold/45" />
      <span className="size-1 rotate-45 rounded-[1px] bg-accent-gold/55" />
      <KawungMark size={16} className="opacity-80" />
      <span className="size-1 rotate-45 rounded-[1px] bg-accent-gold/55" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-border to-accent-gold/45" />
    </div>
  );
}
