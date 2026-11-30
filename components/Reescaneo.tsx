"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2, Download, FileCheck2, History, Plus, RefreshCw, ScanLine, ShieldCheck, Trash2, Undo2, Upload, Users, XCircle } from "lucide-react";
import { EQUIPO, persona } from "@/lib/mock/equipo";
import { BLOQUES } from "@/lib/mock/sesion";
import { MODO_TXT, PAGINAS, RECURSOS, aConsulta, direccion, recursoDe, tituloDe } from "@/lib/muestra";
import { cumple, cumpleDominio } from "@/lib/reglas";
import { leer, pedir, visitar } from "@/lib/sonda";
import { ahora, espera, useTablero } from "@/lib/store";
import type { Config, Destino, EstadoHallazgo, IdRecurso, Respuesta } from "@/lib/tipos";
import Encabezado from "./Encabezado";
import { nombreRecurso } from "./Csp";
import { Muro } from "./three";
import { Campo, Persona, Skel, bajar, csv } from "./ui";

const E404_TXT = { azure: "Genérica de Azure", portada: "Portada con 200", propia: "Propia con 404" } as const;
const MARCO_TXT = { no: "Sin protección", meta: "En etiqueta meta", encabezado: "Como encabezado" } as const;

const resumen = (c: Config): [string, string][] => [
  ["Política de contenido", MODO_TXT[c.csp].nombre],
  ["Recursos decididos", `${Object.values(c.decisiones).filter((x) => x && x !== "pendiente").length} de ${RECURSOS.length}`],
  ["Marcos ajenos", MARCO_TXT[c.marco]],
  ["Permissions-Policy", c.permisos ? "Se envía" : "No se envía"],
  ["Página 404", E404_TXT[c.e404]],
];

export default function Reescaneo() {
  const { e, d, viva, avisa, listo } = useTablero();
  const sonda = useRef<HTMLIFrameElement>(null);
  const [autor, setAutor] = useState("mariana");
  const [nota, setNota] = useState("");
  const [subiendo, setSubiendo] = useState("");
  const [paso, setPaso] = useState("");
  const [progreso, setProgreso] = useState<number | null>(null);
  const [mirando, setMirando] = useState(false);
  const [volviendo, setVolviendo] = useState<string | null>(null);
  const [parcial, setParcial] = useState<Record<string, EstadoHallazgo>>({});

  const a = resumen(viva.config);
  const b = resumen(e.edicion);
  const iguales = aConsulta(viva.config) === aConsulta(e.edicion);
  const ocupado = !!subiendo || progreso !== null || !!volviendo;

  const subir = async () => {
    for (const t of ["Empaquetando los archivos", "Publicando en Azure", "Leyendo la respuesta de la portada"]) {
      setSubiendo(t);
      await espera(650);
    }
    const r = await leer("inicio", e.edicion).catch(() => null);
    d({ t: "subir", autor, nota: nota.trim() || "Cambios de configuración", cuando: ahora() });
    setSubiendo("");
    setNota("");
    avisa(r ? `En producción. La portada responde ${r.estado} con los encabezados nuevos` : "En producción, pero no se pudo leer la portada", r ? "ok" : "alerta");
  };

  const escanear = async () => {
    const marco = sonda.current;
    if (!marco) return;
    const cfg = viva.config;
    const destinos: Destino[] = [...PAGINAS.map((p) => p.id), "inexistente"];
    const vivos = e.hallazgos.filter((h) => h.regla !== "codigo" && h.estado !== "aceptado");
    const cerrados: string[] = [];
    const abiertos: string[] = [];
    const despues: Record<string, string> = {};
    const vista: Record<string, EstadoHallazgo> = {};
    setParcial({});
    setProgreso(0);
    try {
      // 1. el informe: se lee la respuesta real de cada dirección
      const resp = new Map<Destino, Respuesta>();
      for (const dst of destinos) {
        setPaso(`Leyendo ${tituloDe(dst)}`);
        resp.set(dst, await leer(dst, cfg));
        await espera(160);
      }
      setPaso("Comparando con el informe");
      for (let i = 0; i < vivos.length; i++) {
        const h = vivos[i];
        const r = h.pagina ? resp.get(h.pagina) : undefined;
        const c = h.regla === "http" || h.regla === "dominio" ? cumpleDominio(h, e.registros, e.dominios) : r ? cumple(h.regla, r) : { ok: false, dice: "Sin lectura" };
        (c.ok ? cerrados : abiertos).push(h.id);
        despues[h.id] = c.dice;
        vista[h.id] = c.ok ? "cerrado" : "abierto";
        setParcial({ ...vista });
        setProgreso(((i + 1) / e.hallazgos.length) * 1);
        await espera(95);
      }
      setProgreso(1);

      // 2. el visitante: se abre cada página y se envía una consulta
      setMirando(true);
      const perdidos = new Set<IdRecurso>();
      for (const p of PAGINAS) {
        setPaso(`Abriendo ${p.titulo} como un visitante`);
        for (const x of await visitar(marco, direccion(p.id, cfg), 800)) {
          if (x.tipo !== "violacion" || x.disposicion !== "enforce") continue;
          const id = recursoDe(x.directiva, x.bloqueado, x.pagina);
          if (id) perdidos.add(id);
        }
      }
      setPaso("Enviando una consulta de prueba");
      await visitar(marco, direccion("contacto", cfg), 400);
      const llego = await pedir(marco, { orden: "consulta", nombre: "Prueba de reescaneo", texto: "Consulta automática" }, "consulta", 3200);

      setPaso("Tocando el botón de puestos");
      await visitar(marco, direccion("trabajar", cfg), 400);
      if (!(await pedir(marco, { orden: "puestos" }, "uso"))?.anduvo) perdidos.add("puestos");

      // 3. la protección: se mete un script ajeno
      setPaso("Metiendo un script ajeno");
      await visitar(marco, direccion("contacto", cfg), 400);
      const intr = await pedir(marco, { orden: "intruso" }, "intruso", 2600);
      marco.src = "about:blank";

      d({ t: "veredicto", v: { cuando: ahora(), version: viva.version, cerrados, abiertos, perdidos: [...perdidos], formulario: !!llego, frenado: intr?.corrio === false }, despues });
      const visitante = perdidos.size === 0 && !!llego;
      const frenado = intr?.corrio === false;
      if (abiertos.length) avisa(`Quedan ${abiertos.length} hallazgos abiertos`, "alerta");
      else if (!visitante) avisa("El informe pasa, pero el sitio perdió funciones", "alerta");
      else if (!frenado) avisa("El informe pasa, pero el script ajeno entró", "alerta");
      else avisa("Las tres respuestas están en orden");
    } catch {
      avisa("El reescaneo se cortó antes de terminar. No se cambió ningún hallazgo", "alerta");
    }
    setMirando(false);
    setPaso("");
    setProgreso(null);
    setParcial({});
  };

  const v = e.veredictos[0];
  const fichas = useMemo(() => e.hallazgos.map((h) => parcial[h.id] ?? h.estado), [e.hallazgos, parcial]);
  const evidencia = e.hallazgos.filter((h) => h.despues && h.regla !== "codigo");

  return (
    <div className="hoja">
      <Encabezado n={5} titulo="Subida y reescaneo" texto="El equipo sube, el tablero lee lo que quedó en producción y el reescaneo contesta las tres preguntas." />

      <div className="grid dos">
        <section className="tarjeta">
          <h2 className="h-tarjeta">
            <Upload size={18} /> Qué cambia al subir
          </h2>
          <table className="tabla compara" data-tabla="cambios">
            <thead>
              <tr>
                <th>Punto</th>
                <th>Producción, v{viva.version}</th>
                <th>Vista previa</th>
              </tr>
            </thead>
            <tbody>
              {a.map(([k, x], i) => (
                <tr key={k} className={x !== b[i][1] ? "cambia" : ""}>
                  <td>{k}</td>
                  <td>{x}</td>
                  <td>{b[i][1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grid forma-dos">
            <Campo rotulo="Quién sube">
              <select value={autor} onChange={(ev) => setAutor(ev.target.value)}>
                {EQUIPO.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="Nota de la versión">
              <input value={nota} onChange={(ev) => setNota(ev.target.value)} placeholder="Encabezados y 404" maxLength={70} />
            </Campo>
          </div>
          <button type="button" className="btn btn-pri btn-ancho" onClick={subir} disabled={ocupado || iguales}>
            {subiendo ? <RefreshCw size={17} className="gira" /> : <Upload size={17} />}
            {subiendo || (iguales ? "No hay cambios para subir" : "Subir a producción")}
          </button>
        </section>

        <section className="tarjeta">
          <h2 className="h-tarjeta">
            <History size={18} /> Versiones
          </h2>
          {!listo ? (
            <>
              <Skel h={44} />
              <Skel h={44} />
            </>
          ) : (
            <ul className="versiones">
              {e.subidas.map((s) => (
                <li key={s.id} className={s.id === e.viva ? "viva" : ""}>
                  <span className="version-n">v{s.version}</span>
                  <span className="version-txt">
                    <b>{s.nota}</b>
                    <small>
                      {persona(s.autor).nombre} · {s.cuando} · {MODO_TXT[s.config.csp].nombre}
                    </small>
                  </span>
                  {s.id === e.viva ? (
                    <span className="estado cerrado">En producción</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sec btn-p"
                      disabled={ocupado}
                      onClick={async () => {
                        setVolviendo(s.id);
                        await espera(800);
                        d({ t: "volver", id: s.id, cuando: ahora() });
                        setVolviendo(null);
                        avisa(`Producción volvió a la versión ${s.version}`, "info");
                      }}
                    >
                      {volviendo === s.id ? <RefreshCw size={15} className="gira" /> : <Undo2 size={15} />} Volver
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="tarjeta oscura muro-caja">
        <div className="muro-cab">
          <div>
            <h2>Reescaneo sobre la versión {viva.version}</h2>
            <p>{paso || (v ? `Último: ${v.cuando}, versión ${v.version}` : "Cada ficha es un hallazgo del informe")}</p>
          </div>
          <button type="button" className="btn btn-pri btn-g" onClick={escanear} disabled={ocupado}>
            {progreso !== null ? <RefreshCw size={18} className="gira" /> : <ScanLine size={18} />}
            {progreso !== null ? "Escaneando" : "Lanzar reescaneo"}
          </button>
        </div>
        <Muro fichas={fichas} progreso={progreso} />
        <div className={`sonda ${mirando ? "ver" : ""}`}>
          <iframe ref={sonda} title="Recorrido del reescaneo" tabIndex={-1} />
        </div>
      </section>

      <div className="grid veredictos" data-veredictos={v ? v.n : 0}>
        {[
          {
            k: "informe",
            icono: FileCheck2,
            t: "El informe pasa",
            ok: v ? v.abiertos.length === 0 : null,
            d: !v ? "Se lee la respuesta real de siete direcciones y se revisa el DNS." : v.abiertos.length ? `${v.abiertos.length} hallazgos siguen abiertos: ${v.abiertos.slice(0, 6).join(", ")}${v.abiertos.length > 6 ? " y más" : ""}.` : `${v.cerrados.length} hallazgos en orden con su evidencia.`,
          },
          {
            k: "visitante",
            icono: Users,
            t: "El visitante no nota nada",
            ok: v ? v.perdidos.length === 0 && v.formulario : null,
            d: !v
              ? "Se abren las seis páginas, se envía una consulta y se toca el botón de puestos."
              : v.perdidos.length === 0 && v.formulario
                ? "Las seis páginas cargaron completas, la consulta llegó y el botón abrió los puestos."
                : `${v.formulario ? "" : "La consulta no llegó. "}${v.perdidos.length ? `Dejó de andar: ${v.perdidos.map((x) => nombreRecurso(x).toLowerCase()).join(", ")}.` : ""}`,
          },
          {
            k: "proteccion",
            icono: ShieldCheck,
            t: "La política protege",
            ok: v ? v.frenado : null,
            d: !v ? "Se mete un script ajeno y se mira si logra cambiar el teléfono." : v.frenado ? "El script ajeno quedó afuera y el teléfono no cambió." : "El script ajeno corrió y cambió el teléfono de contacto.",
          },
        ].map((x) => (
          <div key={x.k} className={`tarjeta veredicto ${x.ok === null ? "" : x.ok ? "bien" : "mal"}`} data-veredicto={x.k} data-ok={String(x.ok)}>
            <span className="veredicto-ico">
              <x.icono size={22} />
            </span>
            <h3>{x.t}</h3>
            <p>{x.d}</p>
            <span className="veredicto-pie">
              {x.ok === null ? "Sin reescaneo todavía" : x.ok ? (
                <>
                  <CheckCircle2 size={16} /> En orden
                </>
              ) : (
                <>
                  <XCircle size={16} /> Falta
                </>
              )}
            </span>
          </div>
        ))}
      </div>

      <section className="tarjeta sin-relleno">
        <div className="barra">
          <h2 className="h-tarjeta">Antes y después de cada hallazgo</h2>
          <span className="barra-fin">
            <button
              type="button"
              className="btn btn-sec btn-p"
              disabled={!evidencia.length}
              onClick={() => {
                bajar("evidencia.csv", csv([["Id", "Hallazgo", "Dónde", "Antes", "Después", "Estado"], ...evidencia.map((h) => [h.id, h.titulo, h.destino, h.antes, h.despues ?? "", h.estado])]), "text/csv;charset=utf-8");
                avisa("Evidencia bajada");
              }}
            >
              <Download size={16} /> Bajar evidencia
            </button>
          </span>
        </div>
        {evidencia.length === 0 ? (
          <div className="vacio">
            <ScanLine size={26} />
            <p>La columna del después se completa con el primer reescaneo.</p>
          </div>
        ) : (
          <div className="tabla-caja alta">
            <table className="tabla" data-tabla="evidencia">
              <thead>
                <tr>
                  <th>Hallazgo</th>
                  <th>Antes</th>
                  <th>Después</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {evidencia.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <b>{h.id}</b> {h.titulo}
                      <br />
                      <code>{h.destino}</code>
                    </td>
                    <td>
                      <code className="valor">{h.antes}</code>
                    </td>
                    <td>
                      <code className="valor">{h.despues}</code>
                    </td>
                    <td>
                      <span className={`estado ${h.estado}`}>{h.estado === "cerrado" ? "En orden" : "Abierto"}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Tareas />
    </div>
  );
}

function Tareas() {
  const { e, d } = useTablero();
  const [texto, setTexto] = useState("");
  const [bloque, setBloque] = useState(BLOQUES[0]);
  const [quien, setQuien] = useState("mariana");
  const hechas = e.tareas.filter((t) => t.hecha).length;

  return (
    <div className="grid dos">
      <section className="tarjeta">
        <div className="tarjeta-cab">
          <h2 className="h-tarjeta">Lista para la llamada</h2>
          <span className="cuenta" data-cuenta="tareas">
            {hechas} de {e.tareas.length}
          </span>
        </div>
        <div className="avance">
          <span style={{ width: `${e.tareas.length ? (hechas / e.tareas.length) * 100 : 0}%` }} />
        </div>
        {BLOQUES.map((bl) => (
          <div key={bl} className="bloque-t">
            <h3>{bl}</h3>
            <ul className="tareas">
              {e.tareas
                .filter((t) => t.bloque === bl)
                .map((t) => (
                  <li key={t.id} className={t.hecha ? "hecha" : ""}>
                    <label>
                      <input type="checkbox" checked={t.hecha} onChange={() => d({ t: "tarea-marcar", id: t.id })} />
                      <span>{t.texto}</span>
                    </label>
                    <Persona id={t.responsable} />
                    <button type="button" className="icono-btn chico" aria-label={`Borrar ${t.texto}`} onClick={() => d({ t: "tarea-borrar", id: t.id })}>
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        <form
          className="tarea-nueva"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!texto.trim()) return;
            d({ t: "tarea-nueva", tarea: { bloque, texto: texto.trim(), responsable: quien, hecha: false } });
            setTexto("");
          }}
        >
          <input value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Sumar una tarea" aria-label="Tarea nueva" maxLength={90} />
          <select value={bloque} onChange={(ev) => setBloque(ev.target.value)} aria-label="Momento">
            {BLOQUES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select value={quien} onChange={(ev) => setQuien(ev.target.value)} aria-label="Responsable de la tarea">
            {EQUIPO.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-pri btn-p" disabled={!texto.trim()}>
            <Plus size={16} /> Sumar
          </button>
        </form>
      </section>

      <section className="tarjeta">
        <h2 className="h-tarjeta">Registro de la sesión</h2>
        <ul className="eventos">
          {e.eventos.map((x) => (
            <li key={x.id} className="entra-fila">
              <span>{x.texto}</span>
              <small>{x.cuando}</small>
            </li>
          ))}
        </ul>
        <h3 className="h-eq">Equipo en la llamada</h3>
        <div className="equipo">
          {EQUIPO.map((p) => (
            <Persona key={p.id} id={p.id} conRol />
          ))}
        </div>
      </section>
    </div>
  );
}
