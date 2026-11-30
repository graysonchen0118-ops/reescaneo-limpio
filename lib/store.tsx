"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { HALLAZGOS } from "./mock/hallazgos";
import { DOMINIOS, REGISTROS } from "./mock/dominio";
import { EVENTOS, SUBIDAS, TAREAS } from "./mock/sesion";
import { HOY, RECURSOS } from "./muestra";
import type { Accionable, Config, Consulta, Decision, Dominios, EstadoHallazgo, Evento, Hallazgo, IdPagina, IdRecurso, ModoCsp, Nota, Registro, Subida, Tarea, Toast, Veredicto } from "./tipos";

export interface Estado {
  hallazgos: Hallazgo[];
  registros: Registro[];
  dominios: Dominios;
  edicion: Config;
  subidas: Subida[];
  /** id de la versión que está en producción */
  viva: string;
  vistos: Partial<Record<IdRecurso, IdPagina[]>>;
  recorridas: IdPagina[];
  usadas: Accionable[];
  consultas: Consulta[];
  intentos: Partial<Record<ModoCsp, number>>;
  tareas: Tarea[];
  eventos: Evento[];
  veredictos: Veredicto[];
  toasts: Toast[];
  seq: number;
}

export type Accion =
  | { t: "hallazgo-guardar"; h: Hallazgo }
  | { t: "hallazgo-nuevo"; h: Omit<Hallazgo, "id"> }
  | { t: "hallazgo-borrar"; id: string }
  | { t: "hallazgo-estado"; id: string; estado: EstadoHallazgo }
  | { t: "hallazgo-nota"; id: string; nota: Omit<Nota, "id"> }
  | { t: "registro-guardar"; r: Registro }
  | { t: "registro-nuevo"; r: Omit<Registro, "id"> }
  | { t: "registro-borrar"; id: string }
  | { t: "dominio-agregar"; nombre: string }
  | { t: "dominio-quitar"; nombre: string }
  | { t: "dominio-predeterminado"; nombre: string | null }
  | { t: "config"; c: Partial<Config> }
  | { t: "decidir"; id: IdRecurso; decision: Decision }
  | { t: "recomendadas"; ids: IdRecurso[] }
  | { t: "visto"; id: IdRecurso; pagina: IdPagina }
  | { t: "recorrida"; pagina: IdPagina }
  | { t: "usada"; accion: Accionable }
  | { t: "consulta"; c: Omit<Consulta, "id"> }
  | { t: "intento"; modo: ModoCsp }
  | { t: "subir"; autor: string; nota: string; cuando: string }
  | { t: "volver"; id: string; cuando: string }
  | { t: "tarea-nueva"; tarea: Omit<Tarea, "id"> }
  | { t: "tarea-marcar"; id: string }
  | { t: "tarea-borrar"; id: string }
  | { t: "veredicto"; v: Omit<Veredicto, "n">; despues: Record<string, string> }
  | { t: "evento"; texto: string; cuando: string }
  | { t: "toast"; texto: string; tono: Toast["tono"] }
  | { t: "toast-fuera"; id: number };

const inicial: Estado = {
  hallazgos: HALLAZGOS,
  registros: REGISTROS,
  dominios: DOMINIOS,
  edicion: { ...HOY, csp: "informe" },
  subidas: SUBIDAS,
  viva: "v3",
  vistos: {},
  recorridas: [],
  usadas: [],
  consultas: [],
  intentos: {},
  tareas: TAREAS,
  eventos: EVENTOS,
  veredictos: [],
  toasts: [],
  seq: 1,
};

function reducir(e: Estado, a: Accion): Estado {
  const id = `n${e.seq}`;
  const sig = { ...e, seq: e.seq + 1 };
  switch (a.t) {
    case "hallazgo-guardar":
      return { ...e, hallazgos: e.hallazgos.map((h) => (h.id === a.h.id ? a.h : h)) };
    case "hallazgo-nuevo": {
      const n = Math.max(0, ...e.hallazgos.map((h) => Number(h.id.replace("H-", "")) || 0)) + 1;
      return { ...e, hallazgos: [{ ...a.h, id: `H-${String(n).padStart(2, "0")}` }, ...e.hallazgos] };
    }
    case "hallazgo-borrar":
      return { ...e, hallazgos: e.hallazgos.filter((h) => h.id !== a.id) };
    case "hallazgo-estado":
      return { ...e, hallazgos: e.hallazgos.map((h) => (h.id === a.id ? { ...h, estado: a.estado } : h)) };
    case "hallazgo-nota":
      return { ...sig, hallazgos: e.hallazgos.map((h) => (h.id === a.id ? { ...h, notas: [...h.notas, { ...a.nota, id }] } : h)) };
    case "registro-guardar":
      return { ...e, registros: e.registros.map((r) => (r.id === a.r.id ? a.r : r)) };
    case "registro-nuevo":
      return { ...sig, registros: [{ ...a.r, id }, ...e.registros] };
    case "registro-borrar":
      return { ...e, registros: e.registros.filter((r) => r.id !== a.id) };
    case "dominio-agregar":
      return e.dominios.agregados.includes(a.nombre) ? e : { ...e, dominios: { ...e.dominios, agregados: [...e.dominios.agregados, a.nombre] } };
    case "dominio-quitar":
      return {
        ...e,
        dominios: { agregados: e.dominios.agregados.filter((n) => n !== a.nombre), predeterminado: e.dominios.predeterminado === a.nombre ? null : e.dominios.predeterminado },
      };
    case "dominio-predeterminado":
      return { ...e, dominios: { ...e.dominios, predeterminado: a.nombre } };
    case "config":
      return { ...e, edicion: { ...e.edicion, ...a.c } };
    case "decidir":
      return { ...e, edicion: { ...e.edicion, decisiones: { ...e.edicion.decisiones, [a.id]: a.decision } } };
    case "recomendadas": {
      const decisiones = { ...e.edicion.decisiones };
      for (const r of RECURSOS) if (a.ids.includes(r.id) && (decisiones[r.id] ?? "pendiente") === "pendiente") decisiones[r.id] = r.recomendada;
      return { ...e, edicion: { ...e.edicion, decisiones } };
    }
    case "visto": {
      const antes = e.vistos[a.id] ?? [];
      return antes.includes(a.pagina) ? e : { ...e, vistos: { ...e.vistos, [a.id]: [...antes, a.pagina] } };
    }
    case "recorrida":
      return e.recorridas.includes(a.pagina) ? e : { ...e, recorridas: [...e.recorridas, a.pagina] };
    case "usada":
      return e.usadas.includes(a.accion) ? e : { ...e, usadas: [...e.usadas, a.accion] };
    case "consulta":
      return { ...sig, consultas: [{ ...a.c, id }, ...e.consultas] };
    case "intento":
      return { ...e, intentos: { ...e.intentos, [a.modo]: (e.intentos[a.modo] ?? 0) + 1 } };
    case "subir": {
      const version = Math.max(0, ...e.subidas.map((s) => s.version)) + 1;
      const s: Subida = { id: `v${version}`, version, config: structuredClone(e.edicion), autor: a.autor, cuando: a.cuando, nota: a.nota };
      return { ...sig, subidas: [s, ...e.subidas], viva: s.id, eventos: [{ id, texto: `Versión ${version} en producción: ${a.nota}`, cuando: a.cuando }, ...e.eventos] };
    }
    case "volver": {
      const s = e.subidas.find((x) => x.id === a.id);
      return s ? { ...sig, viva: a.id, eventos: [{ id, texto: `Producción volvió a la versión ${s.version}`, cuando: a.cuando }, ...e.eventos] } : e;
    }
    case "tarea-nueva":
      return { ...sig, tareas: [...e.tareas, { ...a.tarea, id }] };
    case "tarea-marcar":
      return { ...e, tareas: e.tareas.map((t) => (t.id === a.id ? { ...t, hecha: !t.hecha } : t)) };
    case "tarea-borrar":
      return { ...e, tareas: e.tareas.filter((t) => t.id !== a.id) };
    case "veredicto": {
      const n = e.veredictos.length + 1;
      return {
        ...sig,
        veredictos: [{ ...a.v, n }, ...e.veredictos],
        hallazgos: e.hallazgos.map((h) => {
          if (h.regla === "codigo" || h.estado === "aceptado") return h;
          const despues = a.despues[h.id] ?? h.despues;
          if (a.v.cerrados.includes(h.id)) return { ...h, estado: "cerrado", despues };
          if (a.v.abiertos.includes(h.id)) return { ...h, estado: "abierto", despues };
          return h;
        }),
        eventos: [{ id, texto: `Reescaneo ${n}: ${a.v.cerrados.length} en orden, ${a.v.abiertos.length} abiertos`, cuando: a.v.cuando }, ...e.eventos],
      };
    }
    case "evento":
      return { ...sig, eventos: [{ id, texto: a.texto, cuando: a.cuando }, ...e.eventos] };
    case "toast":
      return { ...sig, toasts: [...e.toasts.slice(-2), { id: e.seq, texto: a.texto, tono: a.tono }] };
    case "toast-fuera":
      return { ...e, toasts: e.toasts.filter((t) => t.id !== a.id) };
  }
}

interface Ctx {
  e: Estado;
  d: React.Dispatch<Accion>;
  viva: Subida;
  avisa: (texto: string, tono?: Toast["tono"]) => void;
  listo: boolean;
}

const Contexto = createContext<Ctx | null>(null);

export function Proveedor({ children }: { children: React.ReactNode }) {
  const [e, d] = useReducer(reducir, inicial);
  const [listo, setListo] = useState(false);

  // la primera carga tarda como tardaría pedirle la lista al servidor
  useEffect(() => {
    const t = setTimeout(() => setListo(true), 650);
    return () => clearTimeout(t);
  }, []);

  const valor = useMemo<Ctx>(
    () => ({
      e,
      d,
      listo,
      viva: e.subidas.find((s) => s.id === e.viva) ?? e.subidas[0],
      avisa: (texto, tono = "ok") => d({ t: "toast", texto, tono }),
    }),
    [e, listo],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTablero() {
  const c = useContext(Contexto);
  if (!c) throw new Error("useTablero fuera del proveedor");
  return c;
}

export const ahora = () => `Hoy, ${new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
export const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
