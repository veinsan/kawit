import type { ReactNode } from "react";
import { switchDemoRole } from "@/app/(public)/masuk/actions";
import type { Role } from "@/lib/roles";

// Demo only: opens the other demo role at `next` without the sign-in page.
export function DemoSwitch({ role, next, className, children }: { role: Role; next: string; className?: string; children: ReactNode }) {
  return (
    <form action={switchDemoRole} className="contents">
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="next" value={next} />
      <button className={className}>{children}</button>
    </form>
  );
}
