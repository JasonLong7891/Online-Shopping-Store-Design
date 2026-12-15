"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@store/ui";
import { NAV } from "@/lib/nav";
import type { Role } from "@/lib/session";

export function Sidebar({ role, subtitle }: { role: Role; subtitle: string }) {
  const path = usePathname();
  return (
    <aside className="print:hidden sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto bg-[#0f172a] px-3 py-5 text-slate-300 lg:block">
      <Link href="/" className="mb-5 flex items-center gap-2.5 px-2">
        <span className="grid size-9 place-items-center rounded-[10px] bg-gradient-to-br from-brand to-ok text-sm font-extrabold text-white">YS</span>
        <span><b className="block text-sm text-white">YourStore Admin</b><span className="text-xs text-slate-400">{subtitle}</span></span>
      </Link>
      {NAV.map((g) => {
        const items = g.items.filter((i) => !i.roles || i.roles.includes(role));
        if (!items.length) return null;
        return (
          <div key={g.group} className="mb-3">
            <div className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-[.12em] text-slate-500">{g.group}</div>
            {items.map((i) => {
              const active = i.href === "/" ? path === "/" : path.startsWith(i.href);
              return (
                <Link key={i.href} href={i.href} className={cx("flex items-center gap-3 rounded-lg border-l-2 px-3 py-2 text-sm transition", active ? "border-brand bg-white/10 font-semibold text-white" : "border-transparent hover:bg-white/5 hover:text-white")}>
                  <span className="w-4 text-center text-xs opacity-80">{i.icon}</span>{i.label}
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
    <nav className="print:hidden flex gap-1 overflow-x-auto border-b border-line bg-[#0f172a] px-3 py-2 lg:hidden">
      {items.map((i) => <Link key={i.href} href={i.href} className={cx("whitespace-nowrap rounded-md px-3 py-1.5 text-xs", (i.href === "/" ? path === "/" : path.startsWith(i.href)) ? "bg-white/15 text-white" : "text-slate-300")}>{i.label}</Link>)}
    </nav>
  );
}
