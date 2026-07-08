import { NextResponse } from "next/server";
import { fetchRentabilidadMensual } from "@/lib/quantix";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const anioRaw = searchParams.get("anio");
  const anio = Number(anioRaw);

  if (!anioRaw || !Number.isInteger(anio) || anio < 2000 || anio > 2100) {
    return NextResponse.json(
      { error: "El parámetro 'anio' es inválido." },
      { status: 400 },
    );
  }

  try {
    const data = await fetchRentabilidadMensual(anio);
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al obtener los datos.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
