"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bug, Check, CheckCircle2, Copy, Footprints, Inbox, Lock, MousePointerClick, RefreshCw, RotateCw, Send, ShieldAlert, Sparkles, TriangleAlert, XCircle } from "lucide-react";
import { MODO_TXT, PAGINAS, RECURSO, RECURSOS, agregados, aConsulta, direccion, recursoDe, rutaDe, tituloDe } from "@/lib/muestra";
import { escuchar, pedir, visitar } from "@/lib/sonda";
import { ahora, espera, useTablero } from "@/lib/store";
import type { Accionable, Decision, Destino, IdPagina, IdRecurso, ModoCsp } from "@/lib/tipos";
import Encabezado from "./Encabezado";
import type { EstadoCapa, Intruso } from "./three/CapasEscena";
import { Capas } from "./three";

const MODOS: ModoCsp[] = ["no", "estricta", "abierta", "informe", "medida"];
const PRUEBAS = [
  ["Lucía Ferreyra", "Necesito mover 12 pallets de Rosario a Mendoza."],
  ["Hernán Paz", "Hacen retiros en Villa Gobernador Gálvez los sábados."],
  ["Estela Murúa", "Busco precio para una carga fría a Neuquén."],
  ["Diego Lascano", "Tengo que mandar bobinas de papel a Córdoba."],
];

const USOS: { id: Accionable; txt: string }[] = [
  { id: "formulario", txt: "Enviar el formulario" },
  { id: "puestos", txt: "Ver los puestos" },
];

type Resultado = { tono: "bien" | "mal" | "alerta"; texto: string } | null;

export default function Csp() {
  const { e, d, avisa } = useTablero();
  const cfg = e.edicion;
  const marco = useRef<HTMLIFrameElement>(null);
  const pagina = useRef<Destino>("inicio");
  const [donde, setDonde] = useState<Destino>("inicio");
  const [cargando, setCargando] = useState(true);
  const [rotos, setRotos] = useState<IdRecurso[]>([]);
  const [intruso, setIntruso] = useState<Intruso>("afuera");
  const [res, setRes] = useState<Resultado>(null);
  const [ocupado, setOcupado] = useState<"" | "recorrer" | "usar" | "enviar" | "ajeno">("");
  const [copiado, setCopiado] = useState(false);
  const turno = useRef(0);
  const modoRef = useRef(cfg.csp);
  modoRef.current = cfg.csp;
  const clave = aConsulta(cfg);

  const abrir = useCallback(
    (p: Destino) => {
      if (!marco.current) return;
      pagina.current = p;
      setDonde(p);
      setCargando(true);
      marco.current.src = direccion(p, cfg);
    },
    // la dirección ya resume toda la configuración
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clave],
  );

  // cada cambio de política o de decisión vuelve a pedir la página con sus encabezados nuevos
  useEffect(() => {
    setRotos([]);
    setIntruso("afuera");
    abrir(pagina.current);
  }, [abrir]);

  useEffect(
    () =>
      escuchar(
        () => marco.current?.contentWindow,
        (a) => {
          const modo = modoRef.current;
          if (a.tipo === "cargada") {
            pagina.current = a.pagina;
            setDonde(a.pagina);
            setCargando(false);
            if (modo === "informe" && a.pagina !== "inexistente") d({ t: "recorrida", pagina: a.pagina });
          }
          if (a.tipo === "violacion" && !a.prueba) {
            const r = recursoDe(a.directiva, a.bloqueado, a.pagina);
            if (!r) return;
            if (a.inventario && modo !== "informe") return;
            if (a.disposicion === "report") d({ t: "visto", id: r, pagina: a.pagina as IdPagina });
            else setRotos((x) => (x.includes(r) ? x : [...x, r]));
          }
          if (a.tipo === "uso" && a.accion && modo === "informe") d({ t: "usada", accion: a.accion });
          if (a.tipo === "intento") d({ t: "intento", modo });
          if (a.tipo === "consulta") d({ t: "consulta", c: { nombre: a.nombre || "Sin nombre", texto: a.texto || "Sin texto", modo, cuando: ahora() } });
          if (a.tipo === "intruso") setIntruso(a.corrio ? "adentro" : "frenado");
        },
      ),
    [d],
  );

  const decision = (id: IdRecurso): Decision => cfg.decisiones[id] ?? "pendiente";
  const vistos = RECURSOS.filter((r) => e.vistos[r.id]?.length);
  const pendientes = vistos.filter((r) => decision(r.id) === "pendiente");
  const faltan = PAGINAS.filter((p) => !e.recorridas.includes(p.id));
  // cubierta: alguien la usó, o el navegador ya avisó al cargar (Firefox lo hace)
  const cubierta = (id: Accionable) => e.usadas.includes(id) || !!e.vistos[id]?.length;
  const sinUsar = USOS.filter((u) => !cubierta(u.id));
  const completo = faltan.length === 0 && sinUsar.length === 0 && pendientes.length === 0 && vistos.length > 0;
  // la trampa: todo abierto y decidido, pero nadie tocó el formulario
  const casi = cfg.csp === "informe" && faltan.length === 0 && pendientes.length === 0 && sinUsar.length > 0;

  const estados = useMemo(() => {
    const m: Partial<Record<IdRecurso, EstadoCapa>> = {};
    for (const r of RECURSOS) {
      const dec = cfg.decisiones[r.id] ?? "pendiente";
      if (dec === "fuera") m[r.id] = "fuera";
      else if (rotos.includes(r.id)) m[r.id] = "bloqueado";
      else if (cfg.csp === "informe" && e.vistos[r.id]?.length && dec === "pendiente") m[r.id] = "avisa";
      else m[r.id] = "ok";
    }
    return m;
  }, [cfg, rotos, e.vistos]);

  const recorrer = async () => {
    if (!marco.current) return;
    setOcupado("recorrer");
    setRes(null);
    for (const p of PAGINAS) {
      pagina.current = p.id;
      setDonde(p.id);
      setCargando(true);
      await visitar(marco.current, direccion(p.id, cfg));
    }
    setOcupado("");
    avisa("Se recorrieron las seis páginas");
  };

  const usar = async () => {
    const f = marco.current;
    if (!f) return;
    setOcupado("usar");
    setRes(null);
    for (const u of USOS) {
      const p: IdPagina = u.id === "formulario" ? "contacto" : "trabajar";
      pagina.current = p;
      setDonde(p);
      await visitar(f, direccion(p, cfg), 500);
      await pedir(f, u.id === "formulario" ? { orden: "consulta", nombre: "Prueba de uso", texto: "Consulta para ver qué avisa el navegador" } : { orden: "puestos" }, "uso");
      await espera(1100);
    }
    setOcupado("");
    avisa("Se usaron el formulario y el botón de puestos");
  };

  const enviar = async () => {
    if (!marco.current) return;
    setOcupado("enviar");
    setRes(null);
    if (pagina.current !== "contacto") {
      pagina.current = "contacto";
      setDonde("contacto");
      await visitar(marco.current, direccion("contacto", cfg), 350);
    }
    await espera(350);
    const [nombre, texto] = PRUEBAS[turno.current++ % PRUEBAS.length];
    const llego = await pedir(marco.current, { orden: "consulta", nombre, texto }, "consulta");
    setRes(
      llego
        ? { tono: "bien", texto: `La consulta de ${nombre} llegó a la bandeja.` }
        : { tono: "mal", texto: `${nombre} apretó Enviar, la página se recargó y la consulta no llegó a nadie. En la pantalla no aparece ningún error.` },
    );
    setOcupado("");
  };

  const ajeno = async () => {
    if (!marco.current) return;
    setOcupado("ajeno");
    setRes(null);
    if (pagina.current !== "contacto") {
      pagina.current = "contacto";
      setDonde("contacto");
      await visitar(marco.current, direccion("contacto", cfg), 350);
    }
    const r = await pedir(marco.current, { orden: "intruso" }, "intruso");
    setRes(
      r?.corrio
        ? { tono: cfg.csp === "informe" ? "alerta" : "mal", texto: cfg.csp === "informe" ? "El script ajeno corrió y cambió el teléfono. El modo informe lo avisa, pero no lo frena." : "El script ajeno corrió y cambió el teléfono de contacto. Nadie lo frenó." }
        : { tono: "bien", texto: "El navegador frenó el script ajeno. El teléfono sigue siendo el de siempre." },
    );
    setOcupado("");
  };

  const politica = agregados(cfg);
  const cabecera = politica["Content-Security-Policy-Report-Only"] ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy";
  const texto = politica[cabecera] ?? "";
  const enviadas = e.intentos[cfg.csp] ?? 0;
  const llegaron = e.consultas.filter((c) => c.modo === cfg.csp).length;

  return (
    <div className="hoja">
      <Encabezado
        n={3}
        titulo="CSP en modo de prueba"
        texto="El sitio de abajo llega con la política elegida en sus encabezados reales. Lo que se bloquea, lo bloquea este navegador."
      />

      <div className="modos" role="radiogroup" aria-label="Política de contenido">
        {MODOS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={cfg.csp === m} className={`modo ${m} ${cfg.csp === m ? "activo" : ""}`} disabled={!!ocupado} onClick={() => { setRes(null); d({ t: "config", c: { csp: m } }); }}>
            <b>{MODO_TXT[m].nombre}</b>
            <small>{MODO_TXT[m].que}</small>
          </button>
        ))}
      </div>

      {cfg.csp === "medida" && !completo ? (
        <div className="banda alerta" role="status">
          <TriangleAlert size={20} />
          <span>
            Obligatoria antes de tiempo.{" "}
            {faltan.length ? `Falta recorrer ${faltan.map((p) => p.titulo).join(", ")}. ` : ""}
            {sinUsar.length ? `Nadie probó: ${sinUsar.map((u) => u.txt.toLowerCase()).join(" y ")}. ` : ""}
            {pendientes.length ? `Hay ${pendientes.length} recursos sin decidir. ` : ""}
            Lo que no se vio en modo informe se rompe acá.
          </span>
          <button type="button" className="btn btn-sec btn-p" onClick={() => d({ t: "config", c: { csp: "informe" } })}>
            Volver a informe
          </button>
        </div>
      ) : null}

      <div className="grid lab">
        <div className="col">
          <div className="tarjeta sin-relleno navegador">
            <div className="nav-barra">
              <span className="puntos" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="nav-dir">
                <Lock size={13} />
                <code>vista previa{rutaDe(donde)}</code>
              </span>
              <button type="button" className="icono-btn chico" aria-label="Recargar" onClick={() => abrir(pagina.current)} disabled={!!ocupado}>
                <RotateCw size={15} className={cargando ? "gira" : ""} />
              </button>
            </div>
            <div className="pestanas" role="tablist" aria-label="Páginas del sitio">
              {PAGINAS.map((p) => (
                <button key={p.id} type="button" role="tab" aria-selected={donde === p.id} className={donde === p.id ? "activa" : ""} disabled={!!ocupado} onClick={() => abrir(p.id)}>
                  {e.recorridas.includes(p.id) ? <Check size={13} /> : null}
                  {p.titulo}
                </button>
              ))}
            </div>
            <iframe ref={marco} className="marco-sitio" title="Sitio de muestra" />
          </div>

          <div className="grid acciones">
            <button type="button" className="btn btn-pri" onClick={enviar} disabled={!!ocupado}>
              {ocupado === "enviar" ? <RefreshCw size={17} className="gira" /> : <Send size={17} />} Enviar una consulta
            </button>
            <button type="button" className="btn btn-trampa" onClick={ajeno} disabled={!!ocupado}>
              {ocupado === "ajeno" ? <RefreshCw size={17} className="gira" /> : <Bug size={17} />} Meter un script ajeno
            </button>
            <button type="button" className="btn btn-sec" onClick={recorrer} disabled={!!ocupado}>
              {ocupado === "recorrer" ? <RefreshCw size={17} className="gira" /> : <Footprints size={17} />} Recorrer las seis páginas
            </button>
            <button type="button" className="btn btn-sec" onClick={usar} disabled={!!ocupado}>
              {ocupado === "usar" ? <RefreshCw size={17} className="gira" /> : <MousePointerClick size={17} />} Usar formulario y botón
            </button>
          </div>

          {res ? (
            <div className={`banda ${res.tono}`} role="status" data-resultado={res.tono}>
              {res.tono === "bien" ? <CheckCircle2 size={20} /> : res.tono === "mal" ? <XCircle size={20} /> : <ShieldAlert size={20} />}
              <span>{res.texto}</span>
            </div>
          ) : null}
        </div>

        <div className="col">
          <div className="tarjeta oscura capas-caja">
            <Capas estados={estados} modo={cfg.csp} intruso={intruso} />
            <div className="leyenda">
              <span className="l-ok">Carga</span>
              <span className="l-avisa">Avisa</span>
              <span className="l-mal">Bloqueado</span>
            </div>
          </div>

          <div className="tarjeta">
            <h2 className="h-tarjeta">Qué falta probar</h2>
            <div className="cobertura" aria-label="Páginas recorridas en modo informe">
              {PAGINAS.map((p) => (
                <span key={p.id} className={e.recorridas.includes(p.id) ? "si" : ""}>
                  {e.recorridas.includes(p.id) ? <Check size={12} /> : null}
                  {p.titulo}
                </span>
              ))}
              {USOS.map((u) => (
                <span key={u.id} className={`uso ${cubierta(u.id) ? "si" : ""}`} data-uso={u.id}>
                  {cubierta(u.id) ? <Check size={12} /> : <MousePointerClick size={12} />}
                  {u.txt}
                </span>
              ))}
            </div>
            <p className="suave">
              {e.recorridas.length} de 6 páginas abiertas, {USOS.length - sinUsar.length} de 2 acciones cubiertas. Abrir no alcanza: en los motores de Chrome, Edge y Safari, el código escrito en un formulario o en un botón avisa recién cuando alguien lo usa. Firefox avisa al cargar.
            </p>
            {casi ? (
              <div className="banda alerta" role="status" data-casi>
                <TriangleAlert size={20} />
                <span>
                  {sinUsar.some((u) => u.id === "formulario")
                    ? "Parece que no falta nada, y el formulario todavía no avisó. Si pasa a obligatoria ahora, deja de enviar."
                    : "Parece que no falta nada, y el botón de puestos todavía no avisó. Si pasa a obligatoria ahora, deja de abrir la lista."}
                </span>
                <button type="button" className="btn btn-sec btn-p" onClick={usar} disabled={!!ocupado}>
                  Usarlo ahora
                </button>
              </div>
            ) : null}
            {completo && cfg.csp !== "medida" ? (
              <button type="button" className="btn btn-pri btn-ancho" onClick={() => { d({ t: "config", c: { csp: "medida" } }); avisa("La política pasó a obligatoria en vista previa"); }}>
                <CheckCircle2 size={18} /> Todo decidido, pasarla a obligatoria
              </button>
            ) : null}
          </div>

          <div className="tarjeta bandeja">
            <div className="tarjeta-cab">
              <h2 className="h-tarjeta">
                <Inbox size={18} /> Bandeja de consultas
              </h2>
              <span className={`cuenta ${enviadas > llegaron ? "mal" : ""}`} data-cuenta="consultas">
                {MODO_TXT[cfg.csp].corto}: {enviadas} {enviadas === 1 ? "enviada" : "enviadas"}, {llegaron} {llegaron === 1 ? "llegó" : "llegaron"}
              </span>
            </div>
            {e.consultas.length === 0 ? (
              <p className="suave">Todavía no llegó ninguna. Se puede escribir en el formulario del sitio o usar el botón Enviar una consulta.</p>
            ) : (
              <ul className="consultas">
                {e.consultas.slice(0, 5).map((c) => (
                  <li key={c.id} className="entra-fila">
                    <b>{c.nombre}</b>
                    <span>{c.texto}</span>
                    <small>
                      {MODO_TXT[c.modo].corto} · {c.cuando}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <section className="tarjeta">
        <div className="tarjeta-cab">
          <h2 className="h-tarjeta">Lo que el sitio usa de verdad</h2>
          {pendientes.length ? (
            <button type="button" className="btn btn-sec btn-p" onClick={() => { d({ t: "recomendadas", ids: vistos.map((r) => r.id) }); avisa("Se aplicaron las recomendadas, se pueden cambiar una por una"); }}>
              <Sparkles size={15} /> Usar recomendadas
            </button>
          ) : null}
        </div>
        {vistos.length === 0 ? (
          <div className="vacio">
            <Footprints size={24} />
            <p>Nada todavía. Con la política en modo informe, cada página que se abre suma lo suyo a esta lista.</p>
          </div>
        ) : (
          <ul className="recursos" data-lista="recursos">
            {vistos.map((r) => {
              const dec = decision(r.id);
              const elegida = r.opciones.find((o) => o.id === dec);
              return (
                <li key={r.id} className={`recurso entra-fila ${dec === "pendiente" ? "pendiente" : "decidido"} ${rotos.includes(r.id) ? "roto" : ""}`} data-recurso={r.id}>
                  <div className="recurso-cab">
                    <span>
                      <b>{r.nombre}</b>
                      <small>{r.detalle}</small>
                    </span>
                    <code>{r.directiva}</code>
                  </div>
                  <p className="recurso-sin">
                    <b>Si se bloquea:</b> {r.sinEl}
                  </p>
                  <div className="opciones" role="radiogroup" aria-label={`Qué hacer con ${r.nombre}`}>
                    {r.opciones.map((o) => (
                      <button key={o.id} type="button" role="radio" aria-checked={dec === o.id} className={dec === o.id ? "elegida" : ""} disabled={!!ocupado} onClick={() => d({ t: "decidir", id: r.id, decision: dec === o.id ? "pendiente" : o.id })}>
                        {dec === o.id ? <Check size={14} /> : null}
                        {o.texto}
                      </button>
                    ))}
                  </div>
                  <p className="recurso-motivo">{(elegida ?? r.opciones[0]).motivo}</p>
                  <small className="suave">Visto en {(e.vistos[r.id] ?? []).map((p) => tituloDe(p)).join(", ")}</small>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="tarjeta codigo-caja">
        <div className="tarjeta-cab">
          <h2 className="h-tarjeta">
            <code>{texto ? cabecera : "Sin encabezado de política"}</code>
          </h2>
          <button
            type="button"
            className="btn btn-sec btn-p"
            disabled={!texto}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(texto);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 1600);
              } catch {
                avisa("El navegador no dejó copiar, se puede seleccionar a mano", "alerta");
              }
            }}
          >
            {copiado ? <Check size={15} /> : <Copy size={15} />} {copiado ? "Copiada" : "Copiar"}
          </button>
        </div>
        {texto ? (
          <ul className="directivas" data-politica>
            {texto.split("; ").map((l) => {
              const [k, ...v] = l.split(" ");
              return (
                <li key={k}>
                  <b>{k}</b> <span>{v.join(" ")}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="suave">El sitio responde sin política, como hoy.</p>
        )}
      </div>
    </div>
  );
}

export const nombreRecurso = (id: IdRecurso) => RECURSO[id].nombre;
