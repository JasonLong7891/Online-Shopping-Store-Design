import { db, users, userStoreAccess, eq, asc } from "@/lib/db";
import { hashPassword } from "@store/core/server";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Staff & roles" };
const ROLE_NOTE = { owner: "Everything, all stores", manager: "Their stores: sales, stock, vendors, expenses, P&L, installments, cameras", cashier: "One store: point of sale, stock view, daily expenses, installment collection" };

async function addStaff(f: FormData) {
  "use server";
  const { user } = await getScope(["owner"]);
  await run("/staff", "Staff member added", async () => {
    const role = s(f, "role") as "manager" | "cashier";
    if (!["manager", "cashier"].includes(role)) throw new Error("Pick a role");
    if (s(f, "password").length < 8) throw new Error("Password must be at least 8 characters");
    const storeIds = f.getAll("stores").map(Number).filter(Boolean);
    if (!storeIds.length) throw new Error("Give access to at least one store");
    if (role === "cashier" && storeIds.length > 1) throw new Error("A cashier works in one store");
    await db.transaction(async (tx) => {
      const [u] = await tx.insert(users).values({ name: s(f, "name"), email: s(f, "email").toLowerCase(), role, passwordHash: await hashPassword(s(f, "password")) }).returning();
      await tx.insert(userStoreAccess).values(storeIds.map((storeId) => ({ userId: u.id, storeId })));
      await audit(user.id, "create", "user", u.id, { role, storeIds });
    });
  });
}
async function setActive(f: FormData) {
  "use server";
  const { user } = await getScope(["owner"]);
  await run("/staff", "Updated", async () => {
    if (i(f, "id") === user.id) throw new Error("You cannot disable yourself");
    await db.update(users).set({ isActive: s(f, "active") === "1" }).where(eq(users.id, i(f, "id")));
    await audit(user.id, s(f, "active") === "1" ? "enable" : "disable", "user", i(f, "id"));
  });
}

export default async function Staff({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { user } = await getScope(["owner"]);
  const [list, acc] = await Promise.all([db.select().from(users).orderBy(asc(users.role), asc(users.name)), db.select().from(userStoreAccess)]);
  const storeName = (id: number) => user.stores.find((s) => s.id === id)?.name ?? `#${id}`;
  return (
    <>
      <PageHead title="Staff & roles" sub="Each person sees only what their role and stores allow" />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-3 md:grid-cols-3">{Object.entries(ROLE_NOTE).map(([r, n]) => <div key={r} className="card p-4 text-sm"><b className="capitalize">{r}</b><p className="text-mut">{n}</p></div>)}</div>
      <div className="card mt-5 overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Role</th><th className="th">Stores</th><th className="th">Status</th></tr></thead>
          <tbody>{list.map((u) => (
            <tr key={u.id}><td className="td font-semibold">{u.name}</td><td className="td">{u.email}</td><td className="td capitalize"><span className={u.role === "owner" ? "pill-pay" : u.role === "manager" ? "pill-info" : "pill-neutral"}>{u.role}</span></td>
              <td className="td">{u.role === "owner" ? "All stores" : acc.filter((a) => a.userId === u.id).map((a) => storeName(a.storeId)).join(", ")}</td>
              <td className="td"><form action={setActive} className="flex items-center gap-2"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="active" value={u.isActive ? "0" : "1"} />{u.isActive ? <span className="pill-ok">Active</span> : <span className="pill-neutral">Disabled</span>}{u.id !== user.id && <button className="text-xs text-mut hover:text-ink">{u.isActive ? "Disable" : "Enable"}</button>}</form></td></tr>))}</tbody></table>
      </div>
      <form action={addStaff} className="card mt-5 grid items-end gap-3 p-5 md:grid-cols-4">
        <b className="md:col-span-4">+ Add staff member</b>
        <label><span className="label">Full name</span><input name="name" required className="input" /></label>
        <label><span className="label">Work email (login)</span><input name="email" type="email" required className="input" /></label>
        <label><span className="label">Role</span><select name="role" className="input"><option value="cashier">Cashier</option><option value="manager">Manager</option></select></label>
        <label><span className="label">Starting password</span><input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" /></label>
        <fieldset className="md:col-span-3"><span className="label">Store access</span><div className="flex flex-wrap gap-4 text-sm">{user.stores.map((st) => <label key={st.id} className="flex items-center gap-2"><input type="checkbox" name="stores" value={st.id} className="size-4" />{st.name}</label>)}</div></fieldset>
        <button className="btn-primary">Add</button>
      </form>
    </>
  );
}
