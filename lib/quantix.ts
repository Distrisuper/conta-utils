// Cliente de la API interna Quantix. Se usa únicamente del lado del servidor
// (route handlers), de modo que la URL base queda oculta y no hay problemas de CORS.

export interface MesRentabilidad {
  MES: string; // "2026-01"
  ANIO: number;
  MES_NUM: number; // 1..12
  TOTAL_PP: number;
  TOTAL_PP_CON_FEE: number;
  COMPRAS_PP: number;
  UNIDADES: number;
  CLIENTES: number;
  COMPROBANTES: number;
  RENTABILIDAD: number; // fracción, ej. 0.2588 = 25,88%
  RENTABILIDAD_SIN_FEE: number;
}

export interface TotalesRentabilidad {
  TOTAL_PP: number;
  TOTAL_PP_CON_FEE: number;
  COMPRAS_PP: number;
  UNIDADES: number;
  RENTABILIDAD: number;
  RENTABILIDAD_SIN_FEE: number;
  MESES: number;
}

export interface RentabilidadMensualResponse {
  data: {
    meses: MesRentabilidad[];
    totales: TotalesRentabilidad;
  };
}

/** Tag de caché para la rentabilidad de un año (invalidable con revalidateTag). */
export function rentabilidadTag(anio: number): string {
  return `rentabilidad-${anio}`;
}

export async function fetchRentabilidadMensual(
  anio: number,
): Promise<RentabilidadMensualResponse> {
  const base = process.env.QUANTIX_API_BASE;
  if (!base) {
    throw new Error("Falta la variable de entorno QUANTIX_API_BASE.");
  }

  const desde = `${anio}-01-01`;
  const hasta = `${anio}-12-31`;
  const url = `${base.replace(/\/$/, "")}/rentabilidad/mensual/?desde=${desde}&hasta=${hasta}`;

  // La query agrega un año entero, así que se cachea en el Data Cache de Next.
  // Año en curso: 1 h (los meses recientes aún cambian). Años pasados: 1 día
  // (casi inmutables, pero puede corregirse un asiento viejo en Quantix).
  // El tag permite invalidar on-demand tras reescribir un mes (revalidateTag).
  const esPasado = anio < new Date().getFullYear();
  const res = await fetch(url, {
    next: {
      revalidate: esPasado ? 86400 : 3600,
      tags: [rentabilidadTag(anio)],
    },
  });
  if (!res.ok) {
    throw new Error(`La API respondió ${res.status}.`);
  }
  return (await res.json()) as RentabilidadMensualResponse;
}
