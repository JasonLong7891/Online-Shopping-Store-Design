import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSession, signSession } from "@store/core/server";
import { db, users, stores, userStoreAccess, auditLog, eq, asc } from "@/lib/db";

export const STAFF_COOKIE = "ys_staff";
const STORE_COOKIE = "ys_store";
export type Role = "owner" | "manager" | "cashier";

/** The signed-in staff member with the stores they may see. Cached per request. */
export const currentStaff = cache(async () => {
  const s = await readSession((await cookies()).get(STAFF_COOKIE)?.value);
  if (!s || s.kind !== "staff") return null;
  const [u] = await db.select().from(users).where(eq(users.id, Number(s.sub)));
  if (!u || !u.isActive) return null;
  const all = await db.select().from(stores).where(eq(stores.isActive, true)).orderBy(asc(stores.id));
  let allowed = all;
  if (u.role !== "owner") {
    const acc = await db.select().from(userStoreAccess).where(eq(userStoreAccess.userId, u.id));
    allowed = all.filter((st) => acc.some((a) => a.storeId === st.id));
  }
  return { ...u, stores: allowed };
});

/** Use at the top of every admin page. Redirects to login, or to the overview when the role is not allowed. */
export async function requireStaff(roles?: Role[]) {
  const u = await currentStaff();
  if (!u) redirect("/login");
  if (roles && !roles.includes(u.role)) redirect("/?denied=1");
  return u;
}

/** Store scope chosen in the top-bar switcher, limited to the stores this user can see. */
export async function getScope(roles?: Role[]) {
  const user = await requireStaff(roles);
  const raw = (await cookies()).get(STORE_COOKIE)?.value ?? "all";
  const picked = user.stores.find((s) => String(s.id) === raw);
  // Cashiers always work in a single store
  const store = picked ?? (user.role === "cashier" || user.stores.length === 1 ? user.stores[0] : null);
  const storeIds = store ? [store.id] : user.stores.map((s) => s.id);
  return { user, store, storeIds, label: store ? store.name : `All stores (${user.stores.length})` };
}

export async function setStoreCookie(v: string) {
  (await cookies()).set(STORE_COOKIE, v, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}
export async function startStaffSession(id: number, role: Role, name: string) {
  const token = await signSession({ sub: String(id), kind: "staff", role, name }, "12h");
  (await cookies()).set(STAFF_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false", path: "/", maxAge: 60 * 60 * 12 });
}
export async function endStaffSession() { (await cookies()).delete(STAFF_COOKIE); }

export async function audit(userId: number | null, action: string, entity: string, entityId?: string | number, details: Record<string, unknown> = {}) {
  await db.insert(auditLog).values({ userId, action, entity, entityId: entityId == null ? null : String(entityId), details });
}
