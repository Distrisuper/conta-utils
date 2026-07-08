import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signSession,
  timingSafeEqual,
} from "@/lib/auth";

export async function POST(request: Request) {
  const password = process.env.PANEL_PASSWORD;
  const secret = process.env.AUTH_SECRET;

  if (!password || !secret) {
    return NextResponse.json(
      { error: "El servidor no está configurado (faltan variables de entorno)." },
      { status: 500 },
    );
  }

  let provided = "";
  try {
    const body = (await request.json()) as { password?: string };
    provided = body.password ?? "";
  } catch {
    provided = "";
  }

  if (!timingSafeEqual(provided, password)) {
    return NextResponse.json({ error: "Contraseña incorrecta." }, { status: 401 });
  }

  const token = await signSession(secret);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
