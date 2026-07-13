"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AlertCircle, Loader2, RefreshCw, Upload } from "lucide-react";

import type {
  MesRentabilidad,
  RentabilidadMensualResponse,
} from "@/lib/quantix";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const MESES_CORTOS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const chartConfig = {
  rentabilidad: { label: "Rentabilidad", color: "var(--chart-1)" },
} satisfies ChartConfig;

const pctFormatter = new Intl.NumberFormat("es-AR", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formatea una fracción (0.2588) como porcentaje ("25,88 %"). */
function fmtPct(fraction: number | null | undefined): string {
  if (fraction === null || fraction === undefined) return "—";
  return pctFormatter.format(fraction);
}

interface ChartRow {
  mes: string;
  rentabilidad: number | null;
}

interface Props {
  initialYear: number;
  minYear: number;
  maxYear: number;
}

export function RentabilidadView({ initialYear, minYear, maxYear }: Props) {
  const router = useRouter();
  const [year, setYear] = useState(initialYear);
  const [meses, setMeses] = useState<MesRentabilidad[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // MES_NUM del mes que se está reescribiendo en Power BI (null = ninguno).
  const [updating, setUpdating] = useState<number | null>(null);
  // Se incrementa para forzar un refetch del mismo año (botón Reintentar).
  const [reloadKey, setReloadKey] = useState(0);

  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y--) years.push(y);

  // La lógica de fetch vive inline en el effect y solo toca estado después del
  // `await`, así no dispara setState síncrono (react-hooks/set-state-in-effect).
  // El estado de carga se resetea en los handlers que gatillan el refetch.
  useEffect(() => {
    const controller = new AbortController();
    async function fetchRentabilidad() {
      try {
        const res = await fetch(`/api/rentabilidad/mensual?anio=${year}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(data.error ?? `Error ${res.status}.`);
        }
        const json = (await res.json()) as RentabilidadMensualResponse;
        setMeses(json.data?.meses ?? []);
        setError(null);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message);
        setMeses(null);
      } finally {
        setLoading(false);
      }
    }
    fetchRentabilidad();
    return () => controller.abort();
  }, [year, reloadKey]);

  function reload() {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }

  function onYearChange(value: string | null) {
    if (!value) return;
    const y = Number(value);
    setLoading(true);
    setError(null);
    setYear(y);
    // Reflejar el año en la URL para que sea compartible.
    router.replace(`?anio=${y}`, { scroll: false });
  }

  async function actualizarMes(m: MesRentabilidad) {
    const etiqueta = `${MESES_CORTOS[m.MES_NUM - 1]} ${m.ANIO}`;
    setUpdating(m.MES_NUM);
    try {
      const res = await fetch(
        `/api/rentabilidad/actualizar-mes?anio=${m.ANIO}&mes=${m.MES_NUM}`,
        { method: "POST" },
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? `Error ${res.status}.`);
      toast.success(`${etiqueta} reescrito en Power BI.`);
    } catch (err) {
      toast.error(`No se pudo reescribir ${etiqueta}.`, {
        description: (err as Error).message,
      });
    } finally {
      setUpdating(null);
    }
  }

  // Meses del más reciente al más viejo (Dic → Ene si el año está completo).
  // Se usa tanto para el gráfico como para la tabla de detalle, así ambos
  // comparten el mismo orden de columnas.
  const mesesDesc = meses ? [...meses].sort((a, b) => b.MES_NUM - a.MES_NUM) : [];
  const chartData: ChartRow[] = mesesDesc.map((m) => ({
    mes: MESES_CORTOS[m.MES_NUM - 1],
    // Recharts trabaja con porcentaje (0..100).
    rentabilidad: m.RENTABILIDAD * 100,
  }));
  const hasData = !loading && !error && meses && meses.length > 0;
  const isEmpty = !loading && !error && meses && meses.length === 0;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Rentabilidades mensuales
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Rentabilidad de cada mes para el año seleccionado.
          </p>
        </div>

        <Select value={String(year)} onValueChange={onYearChange}>
          <SelectTrigger className="w-28" aria-label="Seleccionar año">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rentabilidad {year}</CardTitle>
          <CardDescription>Valores expresados en porcentaje.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="text-muted-foreground flex h-80 flex-col items-center justify-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm">Cargando rentabilidades de {year}…</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <AlertCircle className="text-destructive h-8 w-8" />
              <p className="text-sm">
                No se pudieron cargar los datos.
                <br />
                <span className="text-muted-foreground">{error}</span>
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={reload}
              >
                <RefreshCw className="h-4 w-4" />
                Reintentar
              </Button>
            </div>
          )}

          {isEmpty && (
            <p className="text-muted-foreground py-16 text-center text-sm">
              No hay datos disponibles para {year}.
            </p>
          )}

          {hasData && (
            <ChartContainer config={chartConfig} className="h-80 w-full">
              <BarChart accessibilityLayer data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="mes"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tickFormatter={(v: number) => `${v.toFixed(0)}%`}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value, name) => (
                        <div className="flex w-full items-center justify-between gap-3">
                          <span className="text-muted-foreground">
                            {chartConfig[name as keyof typeof chartConfig]
                              ?.label ?? name}
                          </span>
                          <span className="font-mono font-medium">
                            {fmtPct((value as number) / 100)}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Bar
                  dataKey="rentabilidad"
                  fill="var(--color-rentabilidad)"
                  radius={4}
                />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {hasData && (
        <Card>
          <CardHeader>
            <CardTitle>Detalle</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="bg-card sticky left-0">Mes</TableHead>
                  {mesesDesc.map((m) => (
                    <TableHead key={m.MES} className="text-right">
                      {MESES_CORTOS[m.MES_NUM - 1]}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="bg-card sticky left-0 font-medium">
                    Rentabilidad
                  </TableCell>
                  {mesesDesc.map((m) => (
                    <TableCell
                      key={m.MES}
                      className="text-right font-mono whitespace-nowrap"
                    >
                      {fmtPct(m.RENTABILIDAD)}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="bg-card sticky left-0 font-medium">
                    Power BI
                  </TableCell>
                  {mesesDesc.map((m) => {
                    const etiqueta = `${MESES_CORTOS[m.MES_NUM - 1]} ${m.ANIO}`;
                    return (
                      <TableCell key={m.MES} className="text-right">
                        <Button
                          variant="outline"
                          size="icon-sm"
                          disabled={updating !== null}
                          onClick={() => actualizarMes(m)}
                          aria-label={`Reescribir ${etiqueta} en Power BI`}
                          title={`Reescribir ${etiqueta} en Power BI`}
                        >
                          {updating === m.MES_NUM ? (
                            <Loader2 className="animate-spin" />
                          ) : (
                            <Upload />
                          )}
                        </Button>
                      </TableCell>
                    );
                  })}
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
