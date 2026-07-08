import { LineChart, type LucideIcon } from "lucide-react";

export interface Tool {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

// Registro central de herramientas: agregar una nueva = sumar una entrada acá
// (aparece en el sidebar y en el home) y crear su ruta bajo app/(panel)/herramientas.
export const TOOLS: Tool[] = [
  {
    title: "Rentabilidades mensuales",
    description: "Visualizá la rentabilidad de cada mes eligiendo un año.",
    href: "/herramientas/rentabilidades-mensuales",
    icon: LineChart,
  },
];
