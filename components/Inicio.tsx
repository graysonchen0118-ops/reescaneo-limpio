"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, FileCheck2, ShieldCheck, TriangleAlert, Users, XCircle } from "lucide-react";
import { DE_FABRICA, MODO_TXT, RECURSOS } from "@/lib/muestra";
import { FOTOS, foto } from "@/lib/fotos";
import { useTablero } from "@/lib/store";
import type { IdRecurso, ModoCsp } from "@/lib/tipos";
import type { EstadoCapa, Intruso } from "./three/CapasEscena";
import { PASOS } from "./Cabecera";
import { Capas } from "./three";
import { Inclina, Revela, Skel } from "./ui";
import { useParallax } from "./useParallax";

const VUELTA: ModoCsp[] = ["estricta", "abierta", "informe", "medida"];
const QUE: Record<string, string> = {
  estricta: "El informe pasa. El formulario, el mapa y las fotos se caen.",
  abierta: "El informe pasa. El script ajeno también.",
  informe: "No se cae nada y cada recurso avisa qué necesita.",
  medida: "Queda lo que el sitio usa. El script ajeno rebota.",
};

const capas = (m: ModoCsp): Partial<Record<IdRecurso, EstadoCapa>> =>
  Object.fromEntries(RECURSOS.map((r) => [r.id, m === "estricta" ? "bloqueado" : m === "informe" ? "avisa" : m === "medida" && r.id === "chat" ? "fuera" : "ok"])) as Partial<Record<IdRecurso, EstadoCapa>>;
const intruso = (m: ModoCsp): Intruso => (m === "abierta" ? "adentro" : m === "medida" ? "frenado" : "afuera");

const AGREGAMOS = [
  ["Content-Security-Policy", "qué puede cargar y ejecutar la página"],
  ["X-Frame-Options y frame-ancestors", "quién puede mostrarla dentro de un marco"],
  ["Permissions-Policy", "cámara, micrófono, ubicación y pagos"],
  ["Una 404 propia", "para que esa ruta también lleve los encabezados"],
];

export default function Inicio() {
  useParallax();
  const { e, listo } = useTablero();
  const [modo, setModo] = useState<ModoCsp>("estricta");
  const [tocado, setTocado] = useState(false);

  useEffect(() => {
    if (tocado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setModo((m) => VUELTA[(VUELTA.indexOf(m) + 1) % VUELTA.length]), 5200);
    return () => clearInterval(t);
  }, [tocado]);

  const v = e.veredictos[0];
  const abiertos = e.hallazgos.filter((h) => h.estado === "abierto" || h.estado === "listo").length;

  return (
    <>
      <section className="portada">
        <div className="portada-3d">
          <Capas estados={capas(modo)} modo={modo} intruso={intruso(modo)} corrida />
        </div>
        <div className="portada-in">
          <div className="portada-texto entra">
            <h1>El informe sale limpio y el sitio sigue igual</h1>
            <p>
              Los hallazgos de Qualys sobre un sitio en Azure Static Web Apps, cerrados paso a paso. Acá se prueba con encabezados de verdad, sobre un sitio de muestra, y es el propio navegador el que bloquea o deja
              pasar.
            </p>
            <div className="portada-acc">
              <Link href="/csp" className="btn btn-pri btn-g">
                Probar la CSP en vivo <ArrowRight size={18} />
              </Link>
              <Link href="/hallazgos" className="btn btn-vidrio btn-g">
                Ver los hallazgos
              </Link>
            </div>
          </div>
          <div className="portada-modos entra" style={{ animationDelay: "0.15s" }}>
            <div className="portada-botones" role="radiogroup" aria-label="Política que recorre la página">
              {VUELTA.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={modo === m}
                  className={`modo-mini ${m} ${modo === m ? "activo" : ""}`}
                  onClick={() => {
                    setTocado(true);
                    setModo(m);
                  }}
                >
                  {MODO_TXT[m].nombre}
                </button>
              ))}
            </div>
            <p className="portada-que" key={modo}>
              {QUE[modo]}
            </p>
          </div>
        </div>
      </section>

      <section className="seccion">
        <Revela className="sec-cab">
          <h2>Tres preguntas, no una</h2>
          <p>Un informe en verde responde solo la primera. Cada reescaneo de este tablero contesta las tres.</p>
        </Revela>
        <div className="grid veredictos">
          {[
            { icono: FileCheck2, t: "El informe pasa", d: v ? (v.abiertos.length ? `Quedan ${v.abiertos.length} hallazgos abiertos` : "Sin hallazgos abiertos") : `${abiertos} hallazgos abiertos, sin reescanear`, ok: v ? v.abiertos.length === 0 : null },
            { icono: Users, t: "El visitante no nota nada", d: v ? (v.perdidos.length || !v.formulario ? "Hay partes del sitio que dejaron de andar" : "Las seis páginas andan completas") : "Se abre cada página y se usa cada formulario", ok: v ? v.perdidos.length === 0 && v.formulario : null },
            { icono: ShieldCheck, t: "La política protege", d: v ? (v.frenado ? "El script ajeno quedó afuera" : "El script ajeno corrió igual") : "Se mete un script ajeno y se mira si corre", ok: v ? v.frenado : null },
          ].map((x, i) => (
            <Revela key={x.t} retraso={i * 90}>
              <Inclina className={`tarjeta veredicto ${x.ok === null ? "" : x.ok ? "bien" : "mal"}`}>
                <span className="veredicto-ico">
                  <x.icono size={22} />
                </span>
                <h3>{x.t}</h3>
                <div>{listo ? <p>{x.d}</p> : <Skel w="80%" />}</div>
                <span className="veredicto-pie">
                  {x.ok === null ? "Todavía sin reescaneo" : x.ok ? (
                    <>
                      <CheckCircle2 size={16} /> En orden
                    </>
                  ) : (
                    <>
                      <XCircle size={16} /> Falta
                    </>
                  )}
                </span>
              </Inclina>
            </Revela>
          ))}
        </div>
      </section>

      <section className="seccion">
        <Revela className="sec-cab">
          <h2>Los cinco pasos</h2>
          <p>Los mismos del esquema, en el mismo orden. El tercero decide el resultado.</p>
        </Revela>
        <div className="grid pasos">
          {PASOS.map((p, i) => (
            <Revela key={p.href} retraso={i * 70}>
              <Link href={p.href} className={`paso ${p.n === 3 ? "decide" : ""}`}>
                <span className="paso-n">
                  {p.n}
                  <p.icono size={18} />
                </span>
                <h3>{p.largo}</h3>
                <p>{p.que}</p>
                <span className="paso-ir">
                  Abrir <ArrowRight size={15} />
                </span>
              </Link>
            </Revela>
          ))}
        </div>
      </section>

      <section className="seccion franja">
        <div className="franja-fotos" aria-hidden="true" data-capas>
          <img className="capa-1" src={foto(FOTOS.puente, 620, 420)} alt="" width={620} height={420} />
          <img className="capa-2" src={foto(FOTOS.patagonia, 520, 360)} alt="" width={520} height={360} />
          <img className="capa-3" src={foto(FOTOS.deposito, 380, 280)} alt="" width={380} height={280} />
        </div>
        <Revela className="franja-txt">
          <h2>Un sitio de muestra para romper tranquilos</h2>
          <p>
            Cargas Ñandubay es una empresa inventada, con un sitio estático de seis páginas. Tiene lo que suele tener cualquier sitio: tipografía de otro dominio, un mapa incrustado, medición de visitas, una biblioteca
            de un CDN, un formulario y un chat viejo que nadie sacó.
          </p>
          <Link href="/csp" className="btn btn-sec">
            Abrir el sitio de muestra
          </Link>
        </Revela>
      </section>

      <section className="seccion">
        <div className="grid dos">
          <Revela className="tarjeta">
            <h2 className="h-tarjeta">Lo que Azure ya envía solo</h2>
            <p className="suave">Es lo que se repite en los sitios públicos medidos. No hace falta configurarlo.</p>
            <ul className="lista-enc">
              {Object.entries(DE_FABRICA).map(([k, val]) => (
                <li key={k}>
                  <code>{k}</code>
                  <span>{val}</span>
                </li>
              ))}
            </ul>
          </Revela>
          <Revela className="tarjeta" retraso={90}>
            <h2 className="h-tarjeta">Lo que falta agregar</h2>
            <p className="suave">Es lo que marca el informe, y entra en staticwebapp.config.json.</p>
            <ul className="lista-enc">
              {AGREGAMOS.map(([k, val]) => (
                <li key={k}>
                  <b>{k}</b>
                  <span>{val}</span>
                </li>
              ))}
            </ul>
            <p className="nota-404">
              <TriangleAlert size={18} />
              <span>
                En los 58 sitios públicos medidos que la usan, la 404 genérica de Azure salió sin ninguno de los encabezados revisados, ni los que Azure agrega solo. Es la puerta de servicio sin cerradura: casi nadie la usa, pero un escaneo la puede probar.
              </span>
            </p>
          </Revela>
        </div>
      </section>
    </>
  );
}
