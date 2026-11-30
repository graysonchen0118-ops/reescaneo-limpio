"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, ChevronLeft, ChevronRight, Download, Pencil, Plus, RefreshCw, Search, Send, Trash2 } from "lucide-react";
import { EQUIPO, persona } from "@/lib/mock/equipo";
import { PAGINAS, rutaDe, tituloDe } from "@/lib/muestra";
import { cumple, cumpleDominio } from "@/lib/reglas";
import { leer } from "@/lib/sonda";
import { ahora, espera, useTablero } from "@/lib/store";
import type { Capa, Destino, EstadoHallazgo, Hallazgo, Regla, Severidad } from "@/lib/tipos";
import Encabezado from "./Encabezado";
import { Campo, Gaveta, Modal, Persona, Skel, bajar, csv } from "./ui";

export const ESTADO_TXT: Record<EstadoHallazgo, string> = { abierto: "Abierto", listo: "Listo para reescaneo", cerrado: "Cerrado", aceptado: "Riesgo aceptado" };
const SEV_TXT: Record<Severidad, string> = { alta: "Alta", media: "Media", baja: "Baja" };
const PESO: Record<Severidad, number> = { alta: 0, media: 1, baja: 2 };
const POR_PAGINA = 10;

type Orden = "id" | "severidad" | "destino" | "estado";

interface Lectura {
  vista: { ok: boolean; dice: string } | null;
  prod: { ok: boolean; dice: string } | null;
}

const VACIO: Omit<Hallazgo, "id"> = {
  titulo: "",
  regla: "marco",
  capa: "Azure",
  severidad: "media",
  destino: "/",
  pagina: "inicio",
  estado: "abierto",
  responsable: "mariana",
  informe: "",
  antes: "",
  despues: null,
  notas: [],
};

const REGLAS: [Regla, string][] = [
  ["marco", "Marco ajeno (clickjacking)"],
  ["csp", "Política de contenido"],
  ["permisos", "Permissions-Policy"],
  ["nosniff", "X-Content-Type-Options"],
  ["referrer", "Referrer-Policy"],
  ["p404", "Página 404"],
  ["codigo", "Código del sitio, sin lectura automática"],
];

export default function Hallazgos() {
  const { e, d, viva, avisa, listo } = useTablero();
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<EstadoHallazgo | "todos" | "pendientes">("pendientes");
  const [capa, setCapa] = useState<Capa | "todas">("todas");
  const [orden, setOrden] = useState<Orden>("severidad");
  const [pag, setPag] = useState(1);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [forma, setForma] = useState<Hallazgo | Omit<Hallazgo, "id"> | null>(null);
  const [borrar, setBorrar] = useState<Hallazgo | null>(null);

  const lista = useMemo(() => {
    const q = texto.trim().toLowerCase();
    return e.hallazgos
      .filter((h) => (estado === "todos" ? true : estado === "pendientes" ? h.estado === "abierto" || h.estado === "listo" : h.estado === estado))
      .filter((h) => capa === "todas" || h.capa === capa)
      .filter((h) => !q || `${h.id} ${h.titulo} ${h.destino} ${persona(h.responsable).nombre}`.toLowerCase().includes(q))
      .sort((a, b) =>
        orden === "severidad" ? PESO[a.severidad] - PESO[b.severidad] || a.id.localeCompare(b.id) : orden === "destino" ? a.destino.localeCompare(b.destino) : orden === "estado" ? a.estado.localeCompare(b.estado) : a.id.localeCompare(b.id),
      );
  }, [e.hallazgos, texto, estado, capa, orden]);

  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const actual = Math.min(pag, paginas);
  useEffect(() => setPag(1), [texto, estado, capa, orden]);
  const filas = lista.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);
  const sel = e.hallazgos.find((h) => h.id === abierto) ?? null;
  const cuenta = (f: (h: Hallazgo) => boolean) => e.hallazgos.filter(f).length;

  const exportar = () => {
    bajar(
      "hallazgos.csv",
      csv([["Id", "Hallazgo", "Dónde", "Capa", "Severidad", "Estado", "Responsable", "Antes", "Después"], ...lista.map((h) => [h.id, h.titulo, h.destino, h.capa, SEV_TXT[h.severidad], ESTADO_TXT[h.estado], persona(h.responsable).nombre, h.antes, h.despues ?? ""])]),
      "text/csv;charset=utf-8",
    );
    avisa(`Se bajaron ${lista.length} hallazgos`);
  };

  return (
    <div className="hoja">
      <Encabezado n={1} titulo="Hallazgos frente al servidor" texto="El informe es una foto de un día. Al lado de cada punto va lo que el sitio responde ahora, leído en el momento." />

      <div className="grid kpis">
        {(
          [
            ["Abiertos", cuenta((h) => h.estado === "abierto"), "mal", "abierto"],
            ["Listos para reescaneo", cuenta((h) => h.estado === "listo"), "alerta", "listo"],
            ["Cerrados", cuenta((h) => h.estado === "cerrado"), "bien", "cerrado"],
            ["En Azure y dominio", cuenta((h) => h.capa !== "Código"), "", "todos"],
          ] as const
        ).map(([t, n, c, f]) => (
          <button key={t} type="button" className={`kpi ${c}`} onClick={() => setEstado(f)}>
            <span>{t}</span>
            {listo ? <b>{n}</b> : <Skel w="48px" h={30} />}
          </button>
        ))}
      </div>

      <div className="tarjeta sin-relleno">
        <div className="barra">
          <label className="buscar">
            <Search size={17} />
            <input value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Buscar por texto, ruta o persona" aria-label="Buscar hallazgos" />
          </label>
          <select value={estado} onChange={(ev) => setEstado(ev.target.value as typeof estado)} aria-label="Estado">
            <option value="pendientes">Pendientes</option>
            <option value="todos">Todos</option>
            {Object.entries(ESTADO_TXT).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select value={capa} onChange={(ev) => setCapa(ev.target.value as typeof capa)} aria-label="Capa">
            <option value="todas">Todas las capas</option>
            <option>Azure</option>
            <option>Dominio</option>
            <option>Código</option>
          </select>
          <label className="orden">
            <ArrowDownUp size={16} />
            <select value={orden} onChange={(ev) => setOrden(ev.target.value as Orden)} aria-label="Ordenar por">
              <option value="severidad">Por severidad</option>
              <option value="id">Por número</option>
              <option value="destino">Por dirección</option>
              <option value="estado">Por estado</option>
            </select>
          </label>
          <span className="barra-fin">
            <button type="button" className="btn btn-sec btn-p" onClick={exportar} disabled={!lista.length}>
              <Download size={16} /> Bajar
            </button>
            <button type="button" className="btn btn-pri btn-p" onClick={() => setForma(VACIO)}>
              <Plus size={16} /> Agregar
            </button>
          </span>
        </div>

        {!listo ? (
          <div className="cargando">
            {Array.from({ length: 6 }, (_, i) => (
              <Skel key={i} h={46} />
            ))}
          </div>
        ) : filas.length === 0 ? (
          <div className="vacio">
            <Search size={26} />
            <p>No hay hallazgos con esos filtros.</p>
            <button
              type="button"
              className="btn btn-sec btn-p"
              onClick={() => {
                setTexto("");
                setEstado("todos");
                setCapa("todas");
              }}
            >
              Ver todos
            </button>
          </div>
        ) : (
          <ul className="filas" data-lista="hallazgos">
            {filas.map((h, i) => (
              <li key={h.id} className="entra-fila" style={{ animationDelay: `${i * 30}ms` }}>
                <button type="button" className="fila-btn" onClick={() => setAbierto(h.id)}>
                  <span className={`sev ${h.severidad}`}>{SEV_TXT[h.severidad]}</span>
                  <span className="fila-txt">
                    <b>{h.titulo}</b>
                    <small>
                      {h.id} · <code>{h.destino}</code>
                    </small>
                  </span>
                  <span className="fila-capa">{h.capa}</span>
                  <Persona id={h.responsable} />
                  <span className={`estado ${h.estado}`}>{ESTADO_TXT[h.estado]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="paginas">
          <span>
            {lista.length} de {e.hallazgos.length}
          </span>
          <span className="paginas-btn">
            <button type="button" className="icono-btn" aria-label="Página anterior" disabled={actual <= 1} onClick={() => setPag(actual - 1)}>
              <ChevronLeft size={18} />
            </button>
            <b>
              {actual} / {paginas}
            </b>
            <button type="button" className="icono-btn" aria-label="Página siguiente" disabled={actual >= paginas} onClick={() => setPag(actual + 1)}>
              <ChevronRight size={18} />
            </button>
          </span>
        </div>
      </div>

      <Gaveta abierta={!!sel} titulo={sel ? `${sel.id}, ${sel.destino}` : ""} onCerrar={() => setAbierto(null)}>
        {sel ? <Detalle key={sel.id} h={sel} onEditar={() => setForma(sel)} onBorrar={() => setBorrar(sel)} versionViva={viva.version} /> : null}
      </Gaveta>

      <Modal abierto={!!forma} titulo={forma && "id" in forma ? `Editar ${forma.id}` : "Agregar un hallazgo"} onCerrar={() => setForma(null)}>
        {forma ? (
          <Formulario
            inicial={forma}
            onGuardar={(h) => {
              if ("id" in h) d({ t: "hallazgo-guardar", h });
              else d({ t: "hallazgo-nuevo", h });
              avisa("id" in h ? "Cambios guardados" : "Hallazgo agregado");
              setForma(null);
            }}
            onCancelar={() => setForma(null)}
          />
        ) : null}
      </Modal>

      <Modal abierto={!!borrar} titulo="Borrar hallazgo" onCerrar={() => setBorrar(null)} ancho={440}>
        <p>
          Se borra <b>{borrar?.id}</b>, {borrar?.titulo.toLowerCase()}. Si el punto sigue en el informe, conviene cerrarlo con su evidencia en lugar de borrarlo.
        </p>
        <div className="modal-acc">
          <button type="button" className="btn btn-sec" onClick={() => setBorrar(null)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-mal"
            onClick={() => {
              if (borrar) d({ t: "hallazgo-borrar", id: borrar.id });
              setBorrar(null);
              setAbierto(null);
              avisa("Hallazgo borrado", "info");
            }}
          >
            <Trash2 size={16} /> Borrar
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Detalle({ h, onEditar, onBorrar, versionViva }: { h: Hallazgo; onEditar: () => void; onBorrar: () => void; versionViva: number }) {
  const { e, d, viva, avisa } = useTablero();
  const [leyendo, setLeyendo] = useState(false);
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [falla, setFalla] = useState(false);
  const [nota, setNota] = useState("");
  const [autor, setAutor] = useState(h.responsable);

  const consultar = async () => {
    setLeyendo(true);
    setFalla(false);
    try {
      if (h.regla === "http" || h.regla === "dominio") {
        await espera(700);
        const r = cumpleDominio(h, e.registros, e.dominios);
        setLectura({ vista: null, prod: r });
      } else if (h.pagina) {
        const [a, b] = await Promise.all([leer(h.pagina, e.edicion), leer(h.pagina, viva.config)]);
        setLectura({ vista: cumple(h.regla, a), prod: cumple(h.regla, b) });
        if (cumple(h.regla, a).ok && h.estado === "abierto") {
          d({ t: "hallazgo-estado", id: h.id, estado: "listo" });
          avisa(`${h.id} pasa en vista previa, quedó listo para reescaneo`);
        }
      }
    } catch {
      setFalla(true);
    }
    setLeyendo(false);
  };

  return (
    <div className="detalle">
      <h4>{h.titulo}</h4>
      <div className="detalle-fila">
        <span className={`sev ${h.severidad}`}>{SEV_TXT[h.severidad]}</span>
        <select value={h.estado} aria-label="Cambiar estado" onChange={(ev) => d({ t: "hallazgo-estado", id: h.id, estado: ev.target.value as EstadoHallazgo })}>
          {Object.entries(ESTADO_TXT).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={h.responsable} aria-label="Cambiar responsable" onChange={(ev) => d({ t: "hallazgo-guardar", h: { ...h, responsable: ev.target.value } })}>
          {EQUIPO.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="comparar">
        <div className="lado informe">
          <span>Lo que dice el informe</span>
          <p>{h.informe}</p>
          <code>{h.antes}</code>
        </div>
        <div className="lado">
          <span>Lo que responde ahora</span>
          {h.regla === "codigo" ? (
            <>
              <p>Corregido por el equipo en el código.</p>
              {h.despues ? <code>{h.despues}</code> : null}
            </>
          ) : leyendo ? (
            <>
              <Skel />
              <Skel w="70%" />
            </>
          ) : falla ? (
            <p className="rojo">No se pudo leer la respuesta. Revisen la conexión y prueben otra vez.</p>
          ) : lectura ? (
            <>
              {lectura.vista ? (
                <p className={`lec ${lectura.vista.ok ? "bien" : "mal"}`} data-lectura="vista">
                  <b>Vista previa</b>
                  <code>{lectura.vista.dice}</code>
                </p>
              ) : null}
              {lectura.prod ? (
                <p className={`lec ${lectura.prod.ok ? "bien" : "mal"}`} data-lectura="produccion">
                  <b>{lectura.vista ? `Producción, versión ${versionViva}` : "Con el DNS cargado"}</b>
                  <code>{lectura.prod.dice}</code>
                </p>
              ) : null}
            </>
          ) : (
            <p className="suave">Todavía sin leer en esta sesión.</p>
          )}
          {h.regla !== "codigo" ? (
            <button type="button" className="btn btn-pri btn-p" onClick={consultar} disabled={leyendo}>
              <RefreshCw size={15} className={leyendo ? "gira" : ""} /> Leer la respuesta
            </button>
          ) : null}
        </div>
      </div>

      <div className="notas">
        <h5>Notas</h5>
        {h.notas.length === 0 ? <p className="suave">Sin notas todavía.</p> : null}
        {h.notas.map((n) => (
          <div key={n.id} className="nota">
            <Persona id={n.autor} />
            <p>{n.texto}</p>
            <small>{n.cuando}</small>
          </div>
        ))}
        <form
          className="nota-nueva"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!nota.trim()) return;
            d({ t: "hallazgo-nota", id: h.id, nota: { autor, texto: nota.trim(), cuando: ahora() } });
            setNota("");
          }}
        >
          <select value={autor} onChange={(ev) => setAutor(ev.target.value)} aria-label="Quién escribe la nota">
            {EQUIPO.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
          <input value={nota} onChange={(ev) => setNota(ev.target.value)} placeholder="Escribir una nota" aria-label="Nota" maxLength={200} />
          <button type="submit" className="icono-btn" aria-label="Guardar nota" disabled={!nota.trim()}>
            <Send size={16} />
          </button>
        </form>
      </div>

      <div className="modal-acc">
        <button type="button" className="btn btn-sec btn-p" onClick={onEditar}>
          <Pencil size={15} /> Editar
        </button>
        <button type="button" className="btn btn-mal btn-p" onClick={onBorrar}>
          <Trash2 size={15} /> Borrar
        </button>
      </div>
    </div>
  );
}

function Formulario({ inicial, onGuardar, onCancelar }: { inicial: Hallazgo | Omit<Hallazgo, "id">; onGuardar: (h: Hallazgo | Omit<Hallazgo, "id">) => void; onCancelar: () => void }) {
  const [h, setH] = useState(inicial);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const deDominio = h.regla === "http" || h.regla === "dominio";

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (h.titulo.trim().length < 5) return setError("El título necesita al menos 5 letras.");
    if (!h.informe.trim()) return setError("Falta copiar lo que dice el informe.");
    setGuardando(true);
    await espera(450);
    onGuardar({ ...h, titulo: h.titulo.trim(), informe: h.informe.trim(), antes: h.antes.trim() || "Sin evidencia guardada" });
  };

  return (
    <form className="forma" onSubmit={guardar}>
      <Campo rotulo="Título">
        <input value={h.titulo} onChange={(ev) => setH({ ...h, titulo: ev.target.value })} placeholder="Falta un encabezado en la portada" maxLength={90} />
      </Campo>
      <div className="grid forma-dos">
        {deDominio ? null : (
          <>
            <Campo rotulo="Qué se revisa">
              <select value={h.regla} onChange={(ev) => setH({ ...h, regla: ev.target.value as Regla, capa: ev.target.value === "codigo" ? "Código" : "Azure" })}>
                {REGLAS.map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="Página">
              <select value={h.pagina ?? "inicio"} onChange={(ev) => setH({ ...h, pagina: ev.target.value as Destino, destino: rutaDe(ev.target.value as Destino) })}>
                {[...PAGINAS.map((p) => p.id), "inexistente" as const].map((p) => (
                  <option key={p} value={p}>
                    {tituloDe(p)}
                  </option>
                ))}
              </select>
            </Campo>
          </>
        )}
        <Campo rotulo="Severidad">
          <select value={h.severidad} onChange={(ev) => setH({ ...h, severidad: ev.target.value as Severidad })}>
            {Object.entries(SEV_TXT).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Responsable">
          <select value={h.responsable} onChange={(ev) => setH({ ...h, responsable: ev.target.value })}>
            {EQUIPO.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo rotulo="Lo que dice el informe">
        <textarea rows={2} value={h.informe} onChange={(ev) => setH({ ...h, informe: ev.target.value })} maxLength={240} />
      </Campo>
      <Campo rotulo="Evidencia de antes">
        <input value={h.antes} onChange={(ev) => setH({ ...h, antes: ev.target.value })} maxLength={120} />
      </Campo>
      {error ? <p className="rojo">{error}</p> : null}
      <div className="modal-acc">
        <button type="button" className="btn btn-sec" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-pri" disabled={guardando}>
          {guardando ? <RefreshCw size={16} className="gira" /> : null} Guardar
        </button>
      </div>
    </form>
  );
}
