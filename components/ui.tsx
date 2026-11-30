"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useTablero } from "@/lib/store";
import { persona } from "@/lib/mock/equipo";
import { cara } from "@/lib/fotos";
import type { Toast } from "@/lib/tipos";

export function Toasts() {
  const { e, d } = useTablero();
  return (
    <div className="toasts" aria-live="polite">
      {e.toasts.map((t) => (
        <Aviso key={t.id} t={t} cerrar={() => d({ t: "toast-fuera", id: t.id })} />
      ))}
    </div>
  );
}

function Aviso({ t, cerrar }: { t: Toast; cerrar: () => void }) {
  const fin = useRef(cerrar);
  fin.current = cerrar;
  // cada aviso tiene su propio reloj: uno nuevo no alarga los anteriores
  useEffect(() => {
    const r = setTimeout(() => fin.current(), 4200);
    return () => clearTimeout(r);
  }, []);
  return (
    <div className={`toast ${t.tono}`} role="status">
      {t.tono === "ok" ? <CheckCircle2 size={18} /> : t.tono === "alerta" ? <AlertTriangle size={18} /> : <Info size={18} />}
      <span>{t.texto}</span>
      <button type="button" aria-label="Cerrar aviso" onClick={cerrar}>
        <X size={14} />
      </button>
    </div>
  );
}

export function Skel({ w = "100%", h = 14 }: { w?: string; h?: number }) {
  return <span className="skel" style={{ width: w, height: h }} />;
}

function usePortal() {
  const [listo, setListo] = useState(false);
  useEffect(() => setListo(true), []);
  return listo;
}

/** Modal montado en body: nunca queda atrapado bajo la cabecera ni corrido por una animación. */
export function Modal({ abierto, titulo, onCerrar, children, ancho = 620 }: { abierto: boolean; titulo: string; onCerrar: () => void; children: React.ReactNode; ancho?: number }) {
  const listo = usePortal();
  useEffect(() => {
    if (!abierto) return;
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onCerrar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierto, onCerrar]);
  if (!listo || !abierto) return null;
  return createPortal(
    <div className="modal-wrap" onMouseDown={(ev) => ev.target === ev.currentTarget && onCerrar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: ancho }}>
        <div className="modal-cab">
          <h3>{titulo}</h3>
          <button type="button" className="icono-btn" aria-label="Cerrar" onClick={onCerrar}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Panel lateral derecho, recortado para no ensanchar la página cuando está cerrado. */
export function Gaveta({ abierta, titulo, onCerrar, children }: { abierta: boolean; titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  const listo = usePortal();
  useEffect(() => {
    if (!abierta) return;
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onCerrar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierta, onCerrar]);
  if (!listo) return null;
  return createPortal(
    <div className={`gaveta-clip ${abierta ? "abierta" : ""}`}>
      <div className="gaveta-velo" onClick={onCerrar} />
      <aside className="gaveta" role="dialog" aria-modal="true" aria-label={titulo} aria-hidden={!abierta}>
        <div className="modal-cab">
          <h3>{titulo}</h3>
          <button type="button" className="icono-btn" aria-label="Cerrar" onClick={onCerrar}>
            <X size={18} />
          </button>
        </div>
        <div className="gaveta-cuerpo">{abierta ? children : null}</div>
      </aside>
    </div>,
    document.body,
  );
}

/** Inclinación en perspectiva bajo el puntero, solo para tarjetas y fotos que no se tocan por dentro. */
export function Inclina({ children, className = "", max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const mover = (ev: React.PointerEvent) => {
    const el = ref.current;
    if (!el || ev.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width - 0.5;
    const y = (ev.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateY(-3px)`;
    el.style.setProperty("--lx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--ly", `${(y + 0.5) * 100}%`);
  };
  const salir = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} className={`inclina ${className}`} onPointerMove={mover} onPointerLeave={salir}>
      {children}
    </div>
  );
}

/** Aparición al entrar en pantalla, con retraso escalonado. */
export function Revela({ children, className = "", retraso = 0, as: Tag = "div" }: { children: React.ReactNode; className?: string; retraso?: number; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLElement>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es[0]?.isIntersecting) {
          setVisto(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as "div";
  return (
    <T ref={ref as React.RefObject<HTMLDivElement>} className={`revela ${visto ? "visto" : ""} ${className}`} style={{ transitionDelay: `${retraso}ms` }}>
      {children}
    </T>
  );
}

export function Persona({ id, conRol = false }: { id: string; conRol?: boolean }) {
  const p = persona(id);
  return (
    <span className="persona">
      <img src={cara(p.foto, 64)} alt="" width={28} height={28} />
      <span>
        <b>{p.nombre}</b>
        {conRol ? <small>{p.rol}</small> : null}
      </span>
    </span>
  );
}

export function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      {children}
    </label>
  );
}

export function Interruptor({ activo, onCambio, children }: { activo: boolean; onCambio: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={activo} className={`interruptor ${activo ? "si" : ""}`} onClick={() => onCambio(!activo)}>
      <span className="interruptor-pista">
        <span />
      </span>
      <span className="interruptor-txt">{children}</span>
    </button>
  );
}

/** Baja un archivo armado en el navegador. */
export function bajar(nombre: string, contenido: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const csv = (filas: (string | number)[][]) => "﻿" + filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
