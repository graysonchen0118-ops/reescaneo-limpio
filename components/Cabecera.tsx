"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FileSearch, Globe, Menu, ScanLine, ShieldCheck, TestTubeDiagonal, X } from "lucide-react";
import { useTablero } from "@/lib/store";

export const PASOS = [
  { href: "/hallazgos", n: 1, txt: "Hallazgos", largo: "Hallazgos frente al servidor", icono: FileSearch, que: "Cada punto del informe al lado de lo que responde el sitio en ese momento." },
  { href: "/dominio", n: 2, txt: "Dominio", largo: "Dominio y https", icono: Globe, que: "http, www y la dirección de Azure terminan en el mismo dominio seguro." },
  { href: "/csp", n: 3, txt: "CSP en prueba", largo: "CSP en modo de prueba", icono: TestTubeDiagonal, que: "El navegador avisa qué se rompería, antes de que lo note un visitante." },
  { href: "/encabezados", n: 4, txt: "Encabezados y 404", largo: "Encabezados y página 404", icono: ShieldCheck, que: "El marco ajeno, los permisos, la 404 propia y el archivo de configuración." },
  { href: "/reescaneo", n: 5, txt: "Reescaneo", largo: "Subida y reescaneo", icono: ScanLine, que: "Se sube en la llamada, se lee cada respuesta y se vuelve a escanear." },
];

export function Marca() {
  return (
    <>
      <span className="marca-sello">
        <ScanLine size={18} strokeWidth={2.4} />
      </span>
      <span className="marca-nombre">
        Reescaneo <b>Limpio</b>
      </span>
    </>
  );
}

export default function Cabecera() {
  const ruta = usePathname();
  const { e, listo } = useTablero();
  const [abierto, setAbierto] = useState(false);
  useEffect(() => setAbierto(false), [ruta]);
  const abiertos = e.hallazgos.filter((h) => h.estado === "abierto" || h.estado === "listo").length;

  return (
    <>
      <header className="cabecera">
        <div className="cabecera-in">
          <button type="button" className="icono-btn solo-movil" aria-label="Abrir menú" onClick={() => setAbierto(true)}>
            <Menu size={20} />
          </button>
          <Link href="/" className="marca" aria-label="Reescaneo Limpio, inicio">
            <Marca />
          </Link>
          <nav className="nav" aria-label="Los cinco pasos">
            {PASOS.map((p) => (
              <Link key={p.href} href={p.href} className={`nav-link ${ruta === p.href ? "activo" : ""} ${p.n === 3 ? "decide" : ""}`}>
                <span className="nav-n">{p.n}</span>
                {p.txt}
              </Link>
            ))}
          </nav>
          <Link href="/hallazgos" className={`chip-abiertos ${abiertos === 0 ? "limpio" : ""}`}>
            <b>{listo ? abiertos : "..."}</b> {abiertos === 1 ? "abierto" : "abiertos"}
          </Link>
        </div>
      </header>

      <div className={`velo ${abierto ? "ver" : ""}`} onClick={() => setAbierto(false)} />
      <aside className={`menu-movil ${abierto ? "abierto" : ""}`} aria-hidden={!abierto}>
        <div className="menu-movil-cab">
          <span className="marca">
            <Marca />
          </span>
          <button type="button" className="icono-btn" aria-label="Cerrar menú" tabIndex={abierto ? 0 : -1} onClick={() => setAbierto(false)}>
            <X size={20} />
          </button>
        </div>
        {PASOS.map((p) => (
          <Link key={p.href} href={p.href} className={`menu-link ${ruta === p.href ? "activo" : ""}`} tabIndex={abierto ? 0 : -1}>
            <span className="nav-n">{p.n}</span>
            {p.largo}
          </Link>
        ))}
      </aside>
    </>
  );
}
