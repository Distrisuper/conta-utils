import { RentabilidadView } from "./_components/rentabilidad-view";

const MIN_YEAR = 2023;

export default async function RentabilidadesMensualesPage({
  searchParams,
}: {
  searchParams: Promise<{ anio?: string }>;
}) {
  const sp = await searchParams;
  const currentYear = new Date().getFullYear();
  const parsed = Number(sp.anio);
  const anio =
    Number.isInteger(parsed) && parsed >= MIN_YEAR && parsed <= currentYear
      ? parsed
      : currentYear;

  return (
    <RentabilidadView
      initialYear={anio}
      minYear={MIN_YEAR}
      maxYear={currentYear}
    />
  );
}
