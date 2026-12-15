"use server";
import { redirect } from "next/navigation";
import { db, users, eq } from "@/lib/db";
import { verifyPassword } from "@store/core/server";
import { startStaffSession, audit } from "@/lib/session";

// Simple in-memory brake on password guessing (per server process). Use Redis when running several servers.
const tries = new Map<string, { n: number; until: number }>();

export async function login(_: { error?: string }, f: FormData): Promise<{ error?: string }> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const t = tries.get(email);
  if (t && t.until > Date.now()) return { error: "Too many attempts. Try again in a few minutes." };
  const [u] = await db.select().from(users).where(eq(users.email, email));
  if (!u || !u.isActive || !(await verifyPassword(String(f.get("password") ?? ""), u.passwordHash))) {
    const n = (t?.n ?? 0) + 1;
    tries.set(email, { n, until: n >= 5 ? Date.now() + 5 * 60_000 : 0 });
    return { error: "Wrong email or password." };
  }
  tries.delete(email);
  await startStaffSession(u.id, u.role, u.name);
  await audit(u.id, "login", "user", u.id);
  const next = String(f.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}
