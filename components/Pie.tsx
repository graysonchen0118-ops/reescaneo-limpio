"use client";

import Link from "next/link";
import { PASOS, Marca } from "./Cabecera";

export default function Pie() {
  return (
    <footer className="pie">
      <div className="pie-in">
        <div className="marca">
          <Marca />
        </div>
        <nav className="pie-nav" aria-label="Pie">
          {PASOS.map((p) => (
            <Link key={p.href} href={p.href}>
              {p.txt}
            </Link>
          ))}
        </nav>
        <p className="pie-legal">© 2026 Reescaneo Limpio. Fotografías de Unsplash, mapa de OpenStreetMap y sus colaboradores.</p>
      </div>
    </footer>
  );
}
