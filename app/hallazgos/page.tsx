import type { Metadata } from "next";
import Hallazgos from "@/components/Hallazgos";

export const metadata: Metadata = { title: "Hallazgos frente al servidor | Reescaneo Limpio" };

export default function Pagina() {
  return <Hallazgos />;
}
