import { randomInt } from "node:crypto";

export const dynamic = "force-dynamic";

/** Recibe el aviso de envío del formulario. El texto que escribe la persona no viaja: se queda en su navegador. */
export async function POST() {
  return Response.json({ numero: `C-${randomInt(1000, 9999)}` }, { status: 201, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
