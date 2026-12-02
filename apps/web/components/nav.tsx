import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { ActiveNavLinks } from "@/components/nav-links";

// exact: active only on this path, not on its children (for a section's root page).
export type NavItem = { href: string; label: string; exact?: boolean; icon?: ReactNode };

// The active state reads the pathname, which suspends on dynamic routes under
// cacheComponents; the fallback renders the same links without it.
export function Nav({ items, label, className, itemClass, activeClass }: {
  items: NavItem[];
  label: string;
  className: string;
  itemClass: string;
  activeClass: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      <Suspense
        fallback={items.map((item) => (
          <Link key={item.href} href={item.href} className={itemClass}>
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ))}
      >
        <ActiveNavLinks items={items} itemClass={itemClass} activeClass={activeClass} />
      </Suspense>
    </nav>
  );
}
