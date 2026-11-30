import type { Metadata } from "next";
import Reescaneo from "@/components/Reescaneo";

export const metadata: Metadata = { title: "Subida y reescaneo | Reescaneo Limpio" };

export default function Pagina() {
  return <Reescaneo />;
}
