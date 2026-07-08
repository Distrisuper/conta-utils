import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { rentabilidadTag } from "@/lib/quantix";

// Proxy server-side del cron que reescribe un mes en Power BI.
// Mantiene el CRON_SECRET en el servidor (nunca llega al navegador).
export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const anio = Number(searchParams.get("anio"));
  const mes = Number(searchParams.get("mes"));

  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
    return NextResponse.json(
      { error: "El parámetro 'anio' es inválido." },
      { status: 400 },
    );
  }
  if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
    return NextResponse.json(
      { error: "El parámetro 'mes' es inválido." },
      { status: 400 },
    );
  }

  const base = process.env.CRON_API_BASE;
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    return NextResponse.json(
      { error: "El servidor no está configurado (faltan CRON_API_BASE / CRON_SECRET)." },
      { status: 500 },
    );
  }

  const url = `${base.replace(/\/$/, "")}/rentabilidad/actualizar-mes?anio=${anio}&mes=${mes}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
    });
    const text = await res.text();

    if (!res.ok) {
      return NextResponse.json(
        { error: `La actualización falló (${res.status}). ${text}`.trim() },
        { status: 502 },
      );
    }

    // El mes se reescribió: invalidar el caché de ese año con expiración
    // inmediata para que la próxima carga del panel traiga datos frescos desde
    // Quantix (sin el paso intermedio stale-while-revalidate de profile "max").
    revalidateTag(rentabilidadTag(anio), { expire: 0 });

    let data: unknown = text;
    try {
      data = JSON.parse(text);
    } catch {
      // el cron puede responder texto plano; se devuelve como está.
    }
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al actualizar el mes.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
