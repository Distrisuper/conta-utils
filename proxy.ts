// En Next.js 16 el antiguo `middleware.ts` se llama `proxy.ts`.
// Protege todo el panel: sin sesión válida redirige a /login.
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const authed = secret ? await verifySession(token, secret) : false;

  if (authed) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  // Se ejecuta en todo salvo /login, las rutas de auth y assets estáticos.
  matcher: [
    "/((?!login|api/auth|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
