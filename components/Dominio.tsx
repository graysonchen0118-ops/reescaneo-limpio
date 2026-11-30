"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert, Copy, Pencil, Plus, RefreshCw, Star, Trash2, XCircle } from "lucide-react";
import { AZURE, RAIZ, WWW } from "@/lib/muestra";
import { IP_REENVIO, IP_REGIONAL, cadenas } from "@/lib/reglas";
import { espera, useTablero } from "@/lib/store";
import type { Cadena, Registro, TipoDns } from "@/lib/tipos";
import Encabezado from "./Encabezado";
import { Rutas } from "./three";
import { Campo, Modal, Skel } from "./ui";

const RES: Record<Cadena["resultado"], string> = { bien: "Llega bien", copia: "Copia del sitio", lento: "Pasa por http", error: "No llega" };
const TIPOS: TipoDns[] = ["A", "ALIAS", "CNAME", "MX", "TXT"];

export default function Dominio() {
  const { e, d, avisa, listo } = useTablero();
  const lista = useMemo(() => cadenas(e.registros, e.dominios), [e.registros, e.dominios]);
  const [marcada, setMarcada] = useState<string | null>(null);
  const [revisando, setRevisando] = useState(false);
  const [forma, setForma] = useState<Registro | Omit<Registro, "id"> | null>(null);
  const [borrar, setBorrar] = useState<Registro | null>(null);
  const bien = lista.filter((c) => c.resultado === "bien").length;

  const revisar = async () => {
    setRevisando(true);
    await espera(900);
    setRevisando(false);
    avisa(bien === 6 ? "Las seis direcciones llegan bien" : `${bien} de 6 direcciones llegan bien`, bien === 6 ? "ok" : "alerta");
  };

  const apex = e.registros.find((r) => r.nombre === "@" && (r.tipo === "A" || r.tipo === "ALIAS"));

  return (
    <div className="hoja">
      <Encabezado
        n={2}
        titulo="Dominio y https"
        texto="Azure pasa de http a https sin que nadie lo configure. Cuando el informe marca http, la respuesta suele venir de un nombre que nunca llega a Azure."
      />

      <div className="tarjeta oscura rutas-caja">
        <Rutas cadenas={lista} marcada={marcada} />
        <div className="rutas-pie">
          <span>
            <b>{bien} de 6</b> direcciones llegan al dominio correcto
          </span>
          <button type="button" className="btn btn-vidrio btn-p" onClick={revisar} disabled={revisando}>
            <RefreshCw size={15} className={revisando ? "gira" : ""} /> Revisar las seis
          </button>
        </div>
      </div>

      <div className="grid dominio-grid">
        <div className="tarjeta">
          <h2 className="h-tarjeta">Salto por salto</h2>
          <ul className="cadenas" onMouseLeave={() => setMarcada(null)}>
            {lista.map((c) => (
              <li key={c.origen} className={`cadena ${c.resultado}`} onMouseEnter={() => setMarcada(c.origen)} data-origen={c.origen}>
                <div className="cadena-cab">
                  {c.resultado === "bien" ? <CheckCircle2 size={18} /> : c.resultado === "error" ? <XCircle size={18} /> : <CircleAlert size={18} />}
                  <code>{c.origen.replace(AZURE, "costa-mansa…azurestaticapps.net")}</code>
                  <span className="cadena-res">{RES[c.resultado]}</span>
                </div>
                {revisando ? (
                  <Skel w="70%" />
                ) : (
                  <div className="saltos">
                    {c.saltos.map((s, i) => (
                      <span key={i} className="salto" title={`${s.url}: ${s.nota}`}>
                        {i ? <ArrowRight size={13} /> : null}
                        <b className={s.codigo === null ? "cod-mal" : s.codigo === 200 ? "cod-bien" : ""}>{s.codigo ?? "sin respuesta"}</b>
                        <small>{s.nota}</small>
                      </span>
                    ))}
                  </div>
                )}
                <p>{c.motivo}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="col">
          <div className="tarjeta">
            <h2 className="h-tarjeta">Dominios en el recurso de Azure</h2>
            <p className="suave">Cuando uno queda como predeterminado, Azure manda hacia ahí a todos los demás, también a su propia dirección.</p>
            <ul className="dominios">
              {[WWW, RAIZ].map((n) => {
                const puesto = e.dominios.agregados.includes(n);
                const pred = e.dominios.predeterminado === n;
                return (
                  <li key={n} className={puesto ? "puesto" : ""}>
                    <code>{n}</code>
                    <span className="dominios-acc">
                      {puesto ? (
                        <>
                          <button
                            type="button"
                            className={`btn btn-p ${pred ? "btn-pri" : "btn-sec"}`}
                            aria-pressed={pred}
                            onClick={() => {
                              d({ t: "dominio-predeterminado", nombre: pred ? null : n });
                              avisa(pred ? "Sin dominio predeterminado" : `${n} es el predeterminado`, pred ? "info" : "ok");
                            }}
                          >
                            <Star size={15} /> {pred ? "Predeterminado" : "Marcar"}
                          </button>
                          <button type="button" className="icono-btn" aria-label={`Quitar ${n}`} onClick={() => d({ t: "dominio-quitar", nombre: n })}>
                            <Trash2 size={16} />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sec btn-p"
                          onClick={() => {
                            d({ t: "dominio-agregar", nombre: n });
                            avisa(`${n} agregado al recurso`);
                          }}
                        >
                          <Plus size={15} /> Agregar
                        </button>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="tarjeta">
            <h2 className="h-tarjeta">El nombre sin www</h2>
            {apex && apex.valor === IP_REENVIO ? (
              <>
                <p>
                  Hoy lo atiende el reenvío del registrador, que responde por http y no conoce https. Es un cartel con la dirección vieja: manda a la gente al lugar correcto, pero la primera cuadra la hace sin protección.
                </p>
                <button
                  type="button"
                  className="btn btn-pri"
                  onClick={() => {
                    d({ t: "registro-guardar", r: { ...apex, tipo: "ALIAS", valor: AZURE, nota: "Sitio en Azure, sin reenvío" } });
                    d({ t: "dominio-agregar", nombre: RAIZ });
                    avisa("El nombre sin www ahora llega a Azure");
                  }}
                >
                  Apuntarlo a Azure
                </button>
              </>
            ) : apex && apex.valor === IP_REGIONAL ? (
              <p>Llega a Azure por una dirección fija. Funciona, pero queda atado a una sola región: solo conviene si el proveedor de DNS no ofrece ALIAS.</p>
            ) : apex ? (
              <p>Llega directo a Azure. Azure responde su http y su https, así que el paso seguro es el primer salto.</p>
            ) : (
              <p className="rojo">No hay ningún registro para el nombre sin www.</p>
            )}
          </div>
        </div>
      </div>

      <div className="tarjeta sin-relleno">
        <div className="barra">
          <h2 className="h-tarjeta">Registros DNS</h2>
          <span className="barra-fin">
            <button type="button" className="btn btn-pri btn-p" onClick={() => setForma({ tipo: "CNAME", nombre: "", valor: "", ttl: 3600, nota: "" })}>
              <Plus size={16} /> Agregar registro
            </button>
          </span>
        </div>
        {!listo ? (
          <div className="cargando">
            <Skel h={40} />
            <Skel h={40} />
            <Skel h={40} />
          </div>
        ) : (
          <div className="tabla-caja">
            <table className="tabla" data-tabla="dns">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Nombre</th>
                  <th>Valor</th>
                  <th>TTL</th>
                  <th>Para qué</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {e.registros.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className={`tipo ${r.tipo}`}>{r.tipo}</span>
                    </td>
                    <td>
                      <code>{r.nombre}</code>
                    </td>
                    <td>
                      <code className="valor">{r.valor}</code>
                    </td>
                    <td>{r.ttl}</td>
                    <td>{r.nota}</td>
                    <td className="tabla-acc">
                      <button type="button" className="icono-btn" aria-label={`Editar ${r.tipo} ${r.nombre}`} onClick={() => setForma(r)}>
                        <Pencil size={15} />
                      </button>
                      <button type="button" className="icono-btn" aria-label={`Borrar ${r.tipo} ${r.nombre}`} onClick={() => setBorrar(r)}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal abierto={!!forma} titulo={forma && "id" in forma ? "Editar registro" : "Agregar registro"} onCerrar={() => setForma(null)}>
        {forma ? (
          <FormaDns
            inicial={forma}
            onGuardar={(r) => {
              if ("id" in r) d({ t: "registro-guardar", r });
              else d({ t: "registro-nuevo", r });
              avisa("Registro guardado");
              setForma(null);
            }}
            onCancelar={() => setForma(null)}
          />
        ) : null}
      </Modal>

      <Modal abierto={!!borrar} titulo="Borrar registro" onCerrar={() => setBorrar(null)} ancho={420}>
        <p>
          Se borra el registro {borrar?.tipo} de <b>{borrar?.nombre}</b>. {borrar?.tipo === "MX" || borrar?.nombre === "correo" ? "Ojo, este sostiene el correo de la empresa." : "El mapa de arriba muestra enseguida qué cambia."}
        </p>
        <div className="modal-acc">
          <button type="button" className="btn btn-sec" onClick={() => setBorrar(null)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-mal"
            onClick={() => {
              if (borrar) d({ t: "registro-borrar", id: borrar.id });
              setBorrar(null);
              avisa("Registro borrado", "info");
            }}
          >
            <Trash2 size={16} /> Borrar
          </button>
        </div>
      </Modal>
    </div>
  );
}

function FormaDns({ inicial, onGuardar, onCancelar }: { inicial: Registro | Omit<Registro, "id">; onGuardar: (r: Registro | Omit<Registro, "id">) => void; onCancelar: () => void }) {
  const { e } = useTablero();
  const [r, setR] = useState(inicial);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const nombre = r.nombre.trim().toLowerCase();
    const valor = r.valor.trim();
    if (!nombre || !valor) return setError("Faltan el nombre y el valor.");
    if (r.tipo === "A" && !/^(\d{1,3}\.){3}\d{1,3}$/.test(valor)) return setError("Un registro A necesita una dirección IP, por ejemplo 203.0.113.10.");
    if (r.tipo === "CNAME" && nombre === "@") return setError("El nombre sin www no admite CNAME. Si el proveedor lo ofrece, corresponde un ALIAS.");
    const unico = r.tipo === "A" || r.tipo === "ALIAS" || r.tipo === "CNAME";
    if (unico && e.registros.some((x) => x.nombre === nombre && ["A", "ALIAS", "CNAME"].includes(x.tipo) && x.id !== ("id" in r ? r.id : "")))
      return setError(`Ya hay un registro que dirige a ${nombre}. Hay que editar ese o borrarlo primero.`);
    setGuardando(true);
    await espera(500);
    onGuardar({ ...r, nombre, valor, nota: r.nota.trim() || "Sin nota" });
  };

  return (
    <form className="forma" onSubmit={guardar}>
      <div className="grid forma-dos">
        <Campo rotulo="Tipo">
          <select value={r.tipo} onChange={(ev) => setR({ ...r, tipo: ev.target.value as TipoDns })}>
            {TIPOS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Nombre">
          <input value={r.nombre} onChange={(ev) => setR({ ...r, nombre: ev.target.value })} placeholder="@ o www" />
        </Campo>
      </div>
      <Campo rotulo="Valor">
        <input value={r.valor} onChange={(ev) => setR({ ...r, valor: ev.target.value })} />
      </Campo>
      <button type="button" className="btn btn-fant btn-p" onClick={() => setR({ ...r, valor: AZURE })}>
        <Copy size={15} /> Usar la dirección de Azure
      </button>
      <div className="grid forma-dos">
        <Campo rotulo="TTL en segundos">
          <input type="number" min={60} max={86400} value={r.ttl} onChange={(ev) => setR({ ...r, ttl: Number(ev.target.value) || 3600 })} />
        </Campo>
        <Campo rotulo="Para qué sirve">
          <input value={r.nota} onChange={(ev) => setR({ ...r, nota: ev.target.value })} maxLength={60} />
        </Campo>
      </div>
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
