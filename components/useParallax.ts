"use client";

import { useEffect } from "react";

/** Mide cuánto le falta a cada grupo de capas para quedar centrado en pantalla: cada capa usa esa distancia con su propia velocidad. */
export function useParallax() {
  useEffect(() => {
    let raf = 0;
    const medir = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>("[data-capas]").forEach((el) => {
        const r = el.getBoundingClientRect();
        const d = r.top + r.height / 2 - window.innerHeight / 2;
        el.style.setProperty("--py", String(Math.max(-700, Math.min(700, Math.round(d)))));
      });
    };
    const alMover = () => {
      if (!raf) raf = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", alMover, { passive: true });
    window.addEventListener("resize", alMover);
    return () => {
      window.removeEventListener("scroll", alMover);
      window.removeEventListener("resize", alMover);
      cancelAnimationFrame(raf);
    };
  }, []);
}
