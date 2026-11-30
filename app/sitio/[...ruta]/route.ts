import type { NextRequest } from "next/server";
import { DE_FABRICA, PAGINAS, agregados, deConsulta } from "@/lib/muestra";
import { GENERICA, html } from "@/lib/servidor/pagina";
import type { IdPagina } from "@/lib/tipos";

export const dynamic = "force-dynamic";

const TIPO = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" };

export async function GET(req: NextRequest, { params }: { params: Promise<{ ruta: string[] }> }) {
  const { ruta } = await params;
  const cfg = deConsulta(req.nextUrl.searchParams);
  const pagina = ruta.length === 1 ? PAGINAS.find((p) => p.id === ruta[0]) : undefined;
  const cabeceras = { ...TIPO, ...DE_FABRICA, ...agregados(cfg) };

  if (pagina) return new Response(html(pagina.id as IdPagina, cfg), { status: 200, headers: cabeceras });
  if (cfg.e404 === "propia") return new Response(html("inexistente", cfg), { status: 404, headers: cabeceras });
  if (cfg.e404 === "portada") return new Response(html("inicio", cfg), { status: 200, headers: cabeceras });
  return new Response(GENERICA, { status: 404, headers: TIPO });
}
