import Image from "next/image";
import type { ReactNode } from "react";

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-sm py-lg text-center text-muted">
      <Image src="/assets/empty.webp" alt="" width={96} height={96} className="size-24" />
      <p className="max-w-[40ch]">{children}</p>
    </div>
  );
}
