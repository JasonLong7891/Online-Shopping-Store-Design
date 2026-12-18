"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { cx } from "@store/ui";
import { NAV } from "@/lib/nav";
import type { Role } from "@/lib/session";

export function Sidebar({ role, subtitle }: { role: Role; subtitle: string }) {
  const path = usePathname();
  return (
    <aside className="print:hidden sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto border-r border-gray-100 bg-white px-3 py-5 lg:block">
      <Link href="/" className="group mb-6 flex items-center gap-2.5 px-2">
        <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white shadow-md transition-transform duration-300 group-hover:rotate-[-6deg]"><ShoppingBag className="size-5" strokeWidth={2.4} /></span>
        <span className="leading-tight"><b className="block text-base font-extrabold tracking-tight text-gradient">YourStore Admin</b><span className="text-xs text-gray-500">{subtitle}</span></span>
      </Link>
      {NAV.map((g) => {
        const items = g.items.filter((i) => !i.roles || i.roles.includes(role));
        if (!items.length) return null;
        return (
          <div key={g.group} className="mb-4">
            <div className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[.12em] text-gray-400">{g.group}</div>
            {items.map((i) => {
              const active = i.href === "/" ? path === "/" : path.startsWith(i.href);
              const Icon = i.icon;
              return (
                <Link key={i.href} href={i.href} className={cx("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors", active ? "bg-yellow-50 font-semibold text-yellow-700" : "text-gray-700 hover:bg-gray-50 hover:text-yellow-600")}>
                  <Icon className={cx("size-4", active ? "text-yellow-600" : "text-gray-400")} />{i.label}
                </Link>
              );
            })}
          </div>
        );
      })}
    </aside>
  );
}

export function MobileNav({ role }: { role: Role }) {
  const path = usePathname();
  const items = NAV.flatMap((g) => g.items).filter((i) => !i.roles || i.roles.includes(role));
  return (
    <nav className="print:hidden sticky top-0 z-30 flex gap-1 overflow-x-auto border-b border-gray-100 bg-white/90 px-3 py-2 backdrop-blur-md lg:hidden">
      {items.map((i) => {
        const active = i.href === "/" ? path === "/" : path.startsWith(i.href);
        const Icon = i.icon;
        return <Link key={i.href} href={i.href} className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium", active ? "bg-yellow-50 text-yellow-700" : "text-gray-600")}><Icon className="size-3.5" />{i.label}</Link>;
      })}
    </nav>
  );
}
