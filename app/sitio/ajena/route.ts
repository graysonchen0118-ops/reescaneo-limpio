import type { NextRequest } from "next/server";
import { deConsulta, direccion } from "@/lib/muestra";

export const dynamic = "force-dynamic";

/**
 * Una página ajena que intenta mostrar el sitio dentro de un marco.
 * "sandbox" le quita el origen propio, así que para el navegador es de verdad otro sitio.
 */
export async function GET(req: NextRequest) {
  const cfg = deConsulta(req.nextUrl.searchParams);
  const dentro = direccion("contacto", { ...cfg, csp: "no" }).replace(/&/g, "&amp;");
  const cuerpo = `<!doctype html>
<html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Página ajena</title>
<link rel="stylesheet" href="/muestra/ajena.css"></head>
<body><iframe title="Sitio encerrado" src="${dentro}"></iframe>
<div id="capa"><p>Su envío de regalo está listo</p><span>Reclamar ahora</span></div>
<script src="/muestra/ajena.js"></script></body></html>`;
  return new Response(cuerpo, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-frame-options": "SAMEORIGIN",
      "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox allow-scripts allow-forms; frame-ancestors 'self'",
    },
  });
}
