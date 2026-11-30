"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Copy, Download, FileJson2, RefreshCw, ShieldOff, XCircle } from "lucide-react";
import { DE_FABRICA, aConsulta, agregados, archivoAzure, direccion } from "@/lib/muestra";
import { leer } from "@/lib/sonda";
import { useTablero } from "@/lib/store";
import type { Aviso, Config, Modo404, ModoMarco, Respuesta } from "@/lib/tipos";
import Encabezado from "./Encabezado";
import { Interruptor, Skel, bajar } from "./ui";

const CASOS: { m: ModoMarco; t: string; d: string }[] = [
  { m: "no", t: "Como está hoy", d: "Sin protección contra marcos." },
  { m: "meta", t: "Puesta en una etiqueta meta", d: "frame-ancestors escrito dentro del HTML." },
  { m: "encabezado", t: "Enviada como encabezado", d: "X-Frame-Options y frame-ancestors en la respuesta." },
];

const VARIANTES: { e: Modo404; t: string; d: string }[] = [
  { e: "azure", t: "La genérica de Azure", d: "Es la que aparece si no se configura nada." },
  { e: "portada", t: "La portada con un 200", d: "Pasa cuando navigationFallback atiende cualquier ruta." },
  { e: "propia", t: "La propia, con su 404", d: "responseOverrides con una página del sitio." },
];

const CLAVES = ["content-security-policy", "x-frame-options", "permissions-policy", "x-content-type-options", "referrer-policy"];

const EXPLICA: [RegExp, string][] = [
  [/globalHeaders/, "Encabezados que Azure suma a cada respuesta del sitio. Las respuestas de una API quedan afuera."],
  [/Report-Only/, "La política candidata. Avisa y no bloquea. Cuando ya no avisa nada, pasa a obligatoria."],
  [/"Content-Security-Policy"/, "La política que el navegador aplica de verdad."],
  [/X-Frame-Options/, "Para navegadores viejos y escáneres que buscan ese nombre. Va junto a frame-ancestors."],
  [/Permissions-Policy/, "Apaga cámara, micrófono, ubicación, pagos y USB. Si algún día usan uno, se habilita solo ese."],
  [/responseOverrides/, "Qué mostrar cuando la respuesta es un error."],
  [/"404"|rewrite/, "Sirve 404.html y conserva el código 404. El archivo va en la raíz de lo que se publica."],
  [/navigationFallback/, "Responde la portada en rutas que no existen. Tapa la 404 y deja un 200 donde no corresponde."],
];

export default function Encabezados() {
  const { e, d, avisa } = useTablero();
  const cfg = e.edicion;

  return (
    <div className="hoja">
      <Encabezado n={4} titulo="Encabezados y página 404" texto="Tres pruebas para ver con los ojos, y al final el archivo que sale de ellas, con cada línea explicada." />
      <Marcos cfg={cfg} onMarco={(v) => { d({ t: "config", c: { marco: v ? "encabezado" : "no" } }); avisa(v ? "La vista previa ya envía la protección de marcos" : "Protección de marcos apagada", v ? "ok" : "alerta"); }} />
      <Pagina404 cfg={cfg} onElegir={(v) => { d({ t: "config", c: { e404: v } }); avisa(v === "propia" ? "La vista previa usa la 404 propia" : "Cambió la página de error", v === "propia" ? "ok" : "alerta"); }} />
      <div className="grid dos">
        <div className="tarjeta">
          <h2 className="h-tarjeta">Permisos del navegador</h2>
          <p>El sitio no usa cámara, ubicación ni pagos. Con este encabezado, un script no puede pedirlos en nombre de la empresa. Chrome y Edge lo aplican; Firefox y Safari todavía no.</p>
          <Interruptor activo={cfg.permisos} onCambio={(v) => d({ t: "config", c: { permisos: v } })}>
            Enviar Permissions-Policy
          </Interruptor>
        </div>
        <div className="tarjeta">
          <h2 className="h-tarjeta">Los que no se tocan</h2>
          <p className="suave">Azure los agrega solo en las páginas del sitio. No hace falta repetirlos en el archivo.</p>
          <div className="fichas">
            {Object.keys(DE_FABRICA).map((k) => (
              <code key={k}>{k}</code>
            ))}
          </div>
        </div>
      </div>
      <Archivo cfg={cfg} />
    </div>
  );
}

/* ---------- el marco ajeno ---------- */

function Marcos({ cfg, onMarco }: { cfg: Config; onMarco: (v: boolean) => void }) {
  const marcos = useRef<Partial<Record<ModoMarco, HTMLIFrameElement | null>>>({});
  const [entro, setEntro] = useState<Partial<Record<ModoMarco, boolean>>>({});
  const [opacidad, setOpacidad] = useState(55);
  const [corriendo, setCorriendo] = useState(true);
  const op = useRef(opacidad);
  op.current = opacidad;

  const mandar = useCallback((v: number) => {
    // la página ajena no tiene origen propio, por eso el destino es "*": viaja solo un número
    for (const f of Object.values(marcos.current)) f?.contentWindow?.postMessage({ opacidad: v / 100 }, "*");
  }, []);

  const probar = useCallback(() => {
    setEntro({});
    setCorriendo(true);
    for (const c of CASOS) {
      const f = marcos.current[c.m];
      if (f) f.src = `/sitio/ajena?m=${c.m}&t=${Date.now()}`;
    }
  }, []);

  useEffect(() => {
    // el sitio encerrado avisa si llegó a cargar: lo reconocemos por el marco que lo contiene
    const f = (ev: MessageEvent) => {
      const a = ev.data as Aviso | undefined;
      if (!a || a.muestra !== true || a.tipo !== "cargada" || ev.origin !== "null") return;
      for (const c of CASOS) {
        const w = marcos.current[c.m]?.contentWindow;
        if (w && ev.source && (ev.source as Window).parent === w) setEntro((x) => ({ ...x, [c.m]: true }));
      }
    };
    window.addEventListener("message", f);
    probar();
    return () => window.removeEventListener("message", f);
  }, [probar]);

  useEffect(() => {
    if (!corriendo) return;
    const t = setTimeout(() => {
      setCorriendo(false);
      mandar(op.current);
    }, 3200);
    return () => clearTimeout(t);
  }, [corriendo, mandar]);

  return (
    <section className="tarjeta">
      <div className="tarjeta-cab">
        <div>
          <h2 className="h-tarjeta">La página dentro de un sitio ajeno</h2>
          <p className="suave">
            Una página ajena mete el formulario de contacto debajo de un premio falso. Quien toca el premio está tocando el sitio de la empresa. Bajen la capa violeta para ver qué hay detrás.
          </p>
        </div>
        <button type="button" className="btn btn-sec btn-p" onClick={probar} disabled={corriendo}>
          <RefreshCw size={15} className={corriendo ? "gira" : ""} /> Repetir
        </button>
      </div>

      <label className="deslizador">
        <span>Capa que engaña</span>
        <input
          type="range"
          min={0}
          max={100}
          value={opacidad}
          onChange={(ev) => {
            const v = Number(ev.target.value);
            setOpacidad(v);
            mandar(v);
          }}
        />
        <b>{opacidad}%</b>
      </label>

      <div className="grid tres">
        {CASOS.map((c) => {
          const si = entro[c.m];
          const estado = si ? "entro" : corriendo ? "espera" : "frenado";
          return (
            <div key={c.m} className={`caso ${estado}`} data-marco={c.m} data-estado={estado}>
              <div className="caso-cab">
                <b>{c.t}</b>
                <small>{c.d}</small>
              </div>
              <iframe
                ref={(el) => {
                  marcos.current[c.m] = el;
                }}
                title={`Prueba de marco: ${c.t}`}
              />
              <div className="caso-res">
                {estado === "espera" ? (
                  <>
                    <RefreshCw size={16} className="gira" /> Cargando
                  </>
                ) : si ? (
                  <>
                    <ShieldOff size={16} /> El sitio se dejó encerrar
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} /> El navegador se negó a mostrarlo
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="remate">
        La del medio es la trampa: el código quedó corregido, se ve en el HTML y el navegador la ignora. frame-ancestors y X-Frame-Options funcionan solo como encabezados.
      </p>
      <Interruptor activo={cfg.marco === "encabezado"} onCambio={onMarco}>
        Enviar los dos como encabezados en la vista previa
      </Interruptor>
    </section>
  );
}

/* ---------- la 404 ---------- */

function Pagina404({ cfg, onElegir }: { cfg: Config; onElegir: (v: Modo404) => void }) {
  const [datos, setDatos] = useState<Partial<Record<Modo404, Respuesta>>>({});
  const [falla, setFalla] = useState(false);
  const [vuelta, setVuelta] = useState(0);

  // las tres se leen con los mismos encabezados del archivo, así lo único que cambia es la página de error
  const base: Config = { ...cfg, csp: "medida", marco: "encabezado", permisos: true };
  const clave = aConsulta(base);

  useEffect(() => {
    let vale = true;
    setDatos({});
    setFalla(false);
    Promise.all(VARIANTES.map((v) => leer("inexistente", { ...base, e404: v.e })))
      .then((rs) => vale && setDatos(Object.fromEntries(rs.map((r, i) => [VARIANTES[i].e, r]))))
      .catch(() => vale && setFalla(true));
    return () => {
      vale = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, vuelta]);

  return (
    <section className="tarjeta">
      <div className="tarjeta-cab">
        <div>
          <h2 className="h-tarjeta">La misma dirección que no existe, tres respuestas</h2>
          <p className="suave">El código y los encabezados se leen del servidor en este momento. La primera copia lo que se midió en sitios públicos de Azure. HSTS no entra en la cuenta, porque el servidor de esta página agrega el suyo en todas las respuestas.</p>
        </div>
        <button type="button" className="btn btn-sec btn-p" onClick={() => setVuelta((x) => x + 1)}>
          <RefreshCw size={15} /> Leer otra vez
        </button>
      </div>
      {falla ? <p className="rojo">No se pudo leer la respuesta. Prueben otra vez.</p> : null}
      <div className="grid tres">
        {VARIANTES.map((v) => {
          const r = datos[v.e];
          const n = r ? CLAVES.filter((k) => r.encabezados[k]).length : 0;
          const bien = r && r.estado === 404 && r.propia404 && n === CLAVES.length;
          return (
            <div key={v.e} className={`caso p404 ${r ? (bien ? "frenado" : "entro") : "espera"}`} data-404={v.e}>
              <div className="caso-cab">
                <b>{v.t}</b>
                <small>{v.d}</small>
              </div>
              <iframe title={`Vista: ${v.t}`} src={direccion("inexistente", { ...base, e404: v.e })} />
              {r ? (
                <div className="p404-datos">
                  <span className={`codigo ${r.estado === 404 ? "bien" : "mal"}`} data-codigo={r.estado}>
                    {r.estado}
                  </span>
                  <span data-encabezados={n}>
                    {n} de {CLAVES.length} encabezados
                  </span>
                  <ul>
                    {CLAVES.map((k) => (
                      <li key={k} className={r.encabezados[k] ? "si" : "no"}>
                        {r.encabezados[k] ? <Check size={13} /> : <XCircle size={13} />} {k}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p404-datos">
                  <Skel w="50%" h={26} />
                  <Skel />
                  <Skel w="80%" />
                </div>
              )}
              <button type="button" className={`btn btn-p ${cfg.e404 === v.e ? "btn-pri" : "btn-sec"}`} aria-pressed={cfg.e404 === v.e} onClick={() => onElegir(v.e)}>
                {cfg.e404 === v.e ? <Check size={15} /> : null}
                {cfg.e404 === v.e ? "En la vista previa" : "Usar esta"}
              </button>
            </div>
          );
        })}
      </div>
      <p className="remate">
        La página genérica no es un detalle de diseño. En los 58 sitios públicos medidos que la usan salió sin ninguno de los encabezados revisados, ni los que Azure agrega solo. Tres de ellos tenían protecciones en la portada. Los hallazgos pueden volver por esa dirección.
      </p>
    </section>
  );
}

/* ---------- el archivo ---------- */

function Archivo({ cfg }: { cfg: Config }) {
  const { avisa } = useTablero();
  const [copiado, setCopiado] = useState(false);
  const texto = archivoAzure(cfg);
  const lineas = texto.split("\n");
  const vacio = texto === "{}";
  const cuantos = Object.keys(agregados(cfg)).length;

  return (
    <section className="tarjeta codigo-caja">
      <div className="tarjeta-cab">
        <div>
          <h2 className="h-tarjeta">
            <FileJson2 size={19} /> <code>staticwebapp.config.json</code>
          </h2>
          <p className="suave">Se arma con lo que está elegido en los pasos 3 y 4. Un JSON no admite comentarios, por eso la explicación va al lado de cada línea.</p>
        </div>
        <span className="barra-fin">
          <button
            type="button"
            className="btn btn-sec btn-p"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(texto);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 1600);
              } catch {
                avisa("El navegador no dejó copiar, se puede bajar el archivo", "alerta");
              }
            }}
          >
            {copiado ? <Check size={15} /> : <Copy size={15} />} {copiado ? "Copiado" : "Copiar"}
          </button>
          <button
            type="button"
            className="btn btn-pri btn-p"
            onClick={() => {
              bajar("staticwebapp.config.json", texto, "application/json");
              avisa("Archivo bajado");
            }}
          >
            <Download size={15} /> Bajar
          </button>
        </span>
      </div>
      {vacio ? (
        <p className="suave">El archivo está vacío: la vista previa responde igual que hoy.</p>
      ) : (
        <div className="archivo" data-archivo data-encabezados={cuantos}>
          {lineas.map((l, i) => {
            const ex = EXPLICA.find(([re]) => re.test(l));
            const repetida = ex && i > 0 && lineas.slice(0, i).some((x) => ex[0].test(x) && ex === EXPLICA.find(([re]) => re.test(x)));
            return (
              <div key={i} className={`linea ${ex && !repetida ? "con" : ""}`}>
                <code>{l}</code>
                {ex && !repetida ? <p>{ex[1]}</p> : <span />}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
