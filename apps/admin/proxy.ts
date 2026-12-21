import { NextResponse, type NextRequest } from "next/server";
import { readSession } from "@store/core/server";

/** Every admin page needs a valid staff session; role checks happen on each page and action. */
export async function proxy(req: NextRequest) {
  const s = await readSession(req.cookies.get("ys_staff")?.value);
  if (!s || s.kind !== "staff") {
    const url = new URL("/login", req.url);
    if (req.nextUrl.pathname !== "/") url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = { matcher: ["/((?!login|_next|img|icon.svg|favicon.ico|api/health|api/cron|api/cameras/auth).*)"] };
