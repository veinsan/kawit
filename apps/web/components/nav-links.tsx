"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/components/nav";

export function ActiveNavLinks({ items, itemClass, activeClass }: {
  items: NavItem[];
  itemClass: string;
  activeClass: string;
}) {
  const pathname = usePathname();
  return items.map((item) => {
    const active =
      pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`${itemClass} ${active ? activeClass : ""}`}
      >
        {item.icon}
        <span>{item.label}</span>
      </Link>
    );
  });
}
