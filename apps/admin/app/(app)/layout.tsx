import { getScope } from "@/lib/session";
import { Sidebar, MobileNav } from "@/components/sidebar";
import { StoreSwitcher } from "@/components/store-switcher";
import { logout } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, store } = await getScope();
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const role = user.role[0].toUpperCase() + user.role.slice(1);
  return (
    <div className="flex lg:bg-[linear-gradient(90deg,#0f172a_15rem,transparent_15rem)]">
      <Sidebar role={user.role} subtitle={store && user.role !== "owner" ? `${role} · ${store.name}` : role} />
      <div className="min-w-0 flex-1">
        <MobileNav role={user.role} />
        <div className="print:hidden flex items-center justify-end gap-3 px-5 pt-5 lg:px-8">
          <StoreSwitcher value={store ? String(store.id) : "all"} stores={user.stores.map((s) => ({ id: s.id, name: s.name }))} allowAll={user.role !== "cashier" && user.stores.length > 1} />
          <form action={logout} className="flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-full bg-violet text-sm font-bold text-white" title={user.name}>{initials}</span>
            <button className="text-xs font-semibold text-mut hover:text-ink">Sign out</button>
          </form>
        </div>
        <div className="px-5 pb-12 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
