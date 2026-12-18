import { getScope } from "@/lib/session";
import { Sidebar, MobileNav } from "@/components/sidebar";
import { StoreSwitcher } from "@/components/store-switcher";
import { logout } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, store } = await getScope();
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const role = user.role[0].toUpperCase() + user.role.slice(1);
  return (
    <div className="flex min-h-screen bg-gray-50 lg:bg-[linear-gradient(90deg,#fff_15rem,transparent_15rem)]">
      <Sidebar role={user.role} subtitle={store && user.role !== "owner" ? `${role} · ${store.name}` : role} />
      <div className="min-w-0 flex-1">
        <MobileNav role={user.role} />
        <div className="print:hidden flex items-center justify-end gap-3 border-b border-gray-100 bg-white/80 px-5 py-3 backdrop-blur-md lg:sticky lg:top-0 lg:z-20 lg:px-8">
          <StoreSwitcher value={store ? String(store.id) : "all"} stores={user.stores.map((s) => ({ id: s.id, name: s.name }))} allowAll={user.role !== "cashier" && user.stores.length > 1} />
          <form action={logout} className="flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 text-sm font-bold text-white shadow-sm" title={user.name}>{initials}</span>
            <button className="rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 transition-colors hover:bg-yellow-50 hover:text-yellow-700">Sign out</button>
          </form>
        </div>
        <div className="px-5 pb-12 pt-6 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
