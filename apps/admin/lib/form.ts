import "server-only";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const i = (f: FormData, k: string) => { const v = Number(s(f, k).replace(/,/g, "")); return Number.isFinite(v) ? Math.round(v) : 0; };

/** Runs a form action and sends the user back with a success or error message in the URL. */
export async function run(path: string, ok: string, fn: () => Promise<unknown>): Promise<never> {
  let msg: string;
  try { await fn(); revalidatePath(path); msg = `ok=${encodeURIComponent(ok)}`; }
  catch (e) { msg = `err=${encodeURIComponent(e instanceof Error ? e.message : "Something went wrong")}`; }
  redirect(`${path}${path.includes("?") ? "&" : "?"}${msg}`);
}
