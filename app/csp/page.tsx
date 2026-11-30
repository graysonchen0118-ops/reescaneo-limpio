import type { Metadata } from "next";
import Csp from "@/components/Csp";

export const metadata: Metadata = { title: "CSP en modo de prueba | Reescaneo Limpio" };

export default function Pagina() {
  return <Csp />;
}
