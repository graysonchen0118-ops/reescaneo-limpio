import { AZURE, MODO_TXT, RAIZ, WWW } from "./muestra";
import type { Cadena, Dominios, Hallazgo, Registro, Regla, Respuesta, Salto } from "./tipos";

export const IP_REENVIO = "198.51.100.24";
export const IP_REGIONAL = "203.0.113.10";

/** Una CSP cuenta solo si se aplica de verdad y limita los scripts. */
const cspActiva = (r: Respuesta) => {
  const v = r.encabezados["content-security-policy"] ?? "";
  return /(^|;\s*)(default-src|script-src)\s/.test(v);
};

export function cumple(regla: Regla, r: Respuesta): { ok: boolean; dice: string } {
  const h = r.encabezados;
  switch (regla) {
    case "marco": {
      const xfo = h["x-frame-options"];
      const fa = /frame-ancestors/.test(h["content-security-policy"] ?? "");
      return xfo || fa ? { ok: true, dice: [xfo && `X-Frame-Options: ${xfo}`, fa && "frame-ancestors 'self'"].filter(Boolean).join(" · ") } : { ok: false, dice: "Sin X-Frame-Options ni frame-ancestors" };
    }
    case "csp": {
      if (cspActiva(r)) return { ok: true, dice: recorta(`Content-Security-Policy: ${h["content-security-policy"]}`) };
      if (h["content-security-policy-report-only"]) return { ok: false, dice: "Solo Content-Security-Policy-Report-Only: avisa, todavía no se aplica" };
      return { ok: false, dice: "Sin Content-Security-Policy que limite scripts" };
    }
    case "permisos":
      return h["permissions-policy"] ? { ok: true, dice: `Permissions-Policy: ${h["permissions-policy"]}` } : { ok: false, dice: "Sin Permissions-Policy" };
    case "nosniff":
      return h["x-content-type-options"] ? { ok: true, dice: `X-Content-Type-Options: ${h["x-content-type-options"]}` } : { ok: false, dice: "Sin X-Content-Type-Options" };
    case "referrer":
      return h["referrer-policy"] ? { ok: true, dice: `Referrer-Policy: ${h["referrer-policy"]}` } : { ok: false, dice: "Sin Referrer-Policy" };
    case "p404":
      if (r.estado !== 404) return { ok: false, dice: `Responde ${r.estado}: una página que no existe no puede dar 200` };
      return r.propia404 ? { ok: true, dice: "404 con la página del sitio" } : { ok: false, dice: "404 con la página genérica de Azure" };
    default:
      return { ok: true, dice: "" };
  }
}

export const recorta = (t: string, n = 110) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/* ---------- dominio: a dónde llega cada dirección ---------- */

type Llegada = "azure" | "reenvio" | "nada" | "otro";

function llegada(nombre: string, regs: Registro[]): Llegada {
  if (nombre === AZURE) return "azure";
  const corto = nombre === RAIZ ? "@" : nombre.replace(`.${RAIZ}`, "");
  const r = regs.find((x) => x.nombre === corto && (x.tipo === "A" || x.tipo === "ALIAS" || x.tipo === "CNAME"));
  if (!r) return "nada";
  const v = r.valor.trim().replace(/\.$/, "").toLowerCase();
  if (r.tipo !== "A" && v === AZURE) return "azure";
  if (r.tipo === "A" && v === IP_REGIONAL) return "azure";
  if (r.tipo === "A" && v === IP_REENVIO) return "reenvio";
  return "otro";
}

export function cadena(esquema: "http" | "https", nombre: string, regs: Registro[], dom: Dominios): Cadena {
  const saltos: Salto[] = [];
  let esq = esquema;
  let nom = nombre;
  const origen = `${esquema}://${nombre}`;
  const base = { origen, nombre, esquema, saltos };
  for (let i = 0; i < 6; i++) {
    const url = `${esq}://${nom}`;
    const d = llegada(nom, regs);
    if (d === "nada") {
      saltos.push({ url, codigo: null, nota: "El nombre no tiene registro" });
      return { ...base, resultado: "error", motivo: "El nombre no resuelve a ningún lado." };
    }
    if (d === "otro") {
      saltos.push({ url, codigo: null, nota: "Responde un servidor que no es Azure" });
      return { ...base, resultado: "error", motivo: "Apunta a un servidor que no es Azure, ahí no llega ningún encabezado del archivo." };
    }
    if (d === "reenvio") {
      if (esq === "https") {
        saltos.push({ url, codigo: null, nota: "El reenvío del registrador no atiende https" });
        return { ...base, resultado: "error", motivo: "Quien escribe la dirección con https ve un error de conexión." };
      }
      saltos.push({ url, codigo: 302, nota: "Reenvío del registrador, todavía por http" });
      nom = WWW;
      continue;
    }
    if (nom !== AZURE && !dom.agregados.includes(nom)) {
      saltos.push({ url, codigo: null, nota: "Azure no tiene este dominio agregado" });
      return { ...base, resultado: "error", motivo: "Llega a Azure, pero el dominio no está agregado en el recurso: el certificado no coincide." };
    }
    if (esq === "http") {
      saltos.push({ url, codigo: 301, nota: "Azure pasa a https en el mismo nombre" });
      esq = "https";
      continue;
    }
    if (dom.predeterminado && dom.predeterminado !== nom) {
      saltos.push({ url, codigo: 301, nota: "Azure lleva al dominio predeterminado" });
      nom = dom.predeterminado;
      continue;
    }
    saltos.push({ url, codigo: 200, nota: "Responde el sitio" });
    break;
  }
  const segura = saltos.length === 1 ? esquema === "https" : (saltos[1]?.url.startsWith("https") ?? false);
  if (!segura) return { ...base, resultado: "lento", motivo: "El primer salto sigue en http, así que el paso a https llega tarde." };
  const fin = saltos[saltos.length - 1]?.url.replace("https://", "");
  if (!dom.predeterminado && fin !== WWW) return { ...base, resultado: "copia", motivo: "El sitio queda publicado dos veces, en direcciones distintas." };
  return { ...base, resultado: "bien", motivo: saltos.length === 1 ? "Responde directo por https." : "El primer salto ya es https y termina en el dominio correcto." };
}

export function cadenas(regs: Registro[], dom: Dominios): Cadena[] {
  const lista: Cadena[] = [];
  for (const n of [WWW, RAIZ, AZURE]) for (const e of ["http", "https"] as const) lista.push(cadena(e, n, regs, dom));
  return lista;
}

export function cumpleDominio(h: Hallazgo, regs: Registro[], dom: Dominios): { ok: boolean; dice: string } {
  const m = h.destino.match(/^(https?):\/\/(.+)$/);
  if (!m) return { ok: true, dice: "" };
  const c = cadena(m[1] as "http" | "https", m[2], regs, dom);
  const camino = c.saltos.map((s) => s.codigo ?? "sin respuesta").join(" → ");
  if (h.regla === "http") return { ok: c.resultado === "bien" || c.resultado === "copia", dice: `${camino}. ${c.motivo}` };
  return { ok: c.resultado === "bien", dice: `${camino}. ${c.motivo}` };
}

export const nombreModo = (m: keyof typeof MODO_TXT) => MODO_TXT[m].nombre;
