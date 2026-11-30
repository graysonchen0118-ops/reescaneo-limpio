"use client";

import dynamic from "next/dynamic";

// Todo lo que toca WebGL se carga solo en el navegador; mientras tanto queda un fondo en la paleta.
export const Fondo = dynamic(() => import("./FondoEscena"), { ssr: false, loading: () => <div className="fondo3d" aria-hidden="true" /> });
export const Capas = dynamic(() => import("./CapasEscena"), { ssr: false, loading: () => <div className="escena3d escena-espera" aria-hidden="true" /> });
export const Rutas = dynamic(() => import("./RutasEscena"), { ssr: false, loading: () => <div className="escena3d escena-rutas" aria-hidden="true" /> });
export const Muro = dynamic(() => import("./MuroEscena"), { ssr: false, loading: () => <div className="escena3d escena-muro" aria-hidden="true" /> });
