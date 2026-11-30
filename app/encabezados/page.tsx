import type { Metadata } from "next";
import Encabezados from "@/components/Encabezados";

export const metadata: Metadata = { title: "Encabezados y página 404 | Reescaneo Limpio" };

export default function Pagina() {
  return <Encabezados />;
}
