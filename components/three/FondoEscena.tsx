"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, mount } from "./kit";

/** Fondo de todo el sitio: respuestas del servidor, como hojas con sus renglones, a distintas profundidades. */
export default function FondoEscena() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, small, reduce } = st;
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
    scene.fog = new THREE.Fog(0xf2f6f7, 16, 46);
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);

    const pinta = (acento: string, semilla: number) => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 320;
      const g = c.getContext("2d")!;
      g.fillStyle = "rgba(255,255,255,0.96)";
      g.beginPath();
      g.roundRect(4, 4, 248, 312, 18);
      g.fill();
      g.strokeStyle = "rgba(13,60,72,0.22)";
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = acento;
      g.beginPath();
      g.roundRect(26, 28, 92, 20, 8);
      g.fill();
      for (let i = 0; i < 8; i++) {
        g.fillStyle = "rgba(13,60,72,0.34)";
        g.fillRect(26, 74 + i * 28, 48 + ((i * 37 + semilla) % 40), 9);
        g.fillStyle = "rgba(13,60,72,0.15)";
        g.fillRect(124, 74 + i * 28, 40 + ((i * 53 + semilla) % 66), 9);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const texturas = [pinta("#0b7a75", 3), pinta("#c8761a", 17), pinta("#1c6f8c", 29)];
    const geo = new THREE.PlaneGeometry(2.6, 3.25);
    const hojas: { m: THREE.Mesh; y: number; f: number; v: number }[] = [];
    const n = small ? 9 : 18;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texturas[i % 3], transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
      const lado = i % 2 ? 1 : -1;
      const z = -4 - ((i * 7.3) % 26);
      m.position.set(lado * (8.4 + ((i * 3.7) % 9) - z * 0.16), 0, z);
      m.rotation.set(0.08, -lado * (0.35 + ((i * 0.17) % 0.4)), lado * 0.05 * (i % 3));
      scene.add(m);
      hojas.push({ m, y: 8 - ((i * 5.9) % 34), f: i * 1.3, v: 0.2 + (i % 4) * 0.07 });
    }

    const puntero = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      puntero.x = (ev.clientX / window.innerWidth) * 2 - 1;
      puntero.y = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    const cur = { x: 0, y: 0, s: window.scrollY };

    st.loop((dt, t) => {
      cur.x = damp(cur.x, puntero.x, 2.4, dt);
      cur.y = damp(cur.y, puntero.y, 2.4, dt);
      cur.s = damp(cur.s, window.scrollY, 4, dt);
      cam.position.set(cur.x * 1.2, -cur.s * 0.0065 - cur.y * 0.6, 12);
      cam.lookAt(cur.x * 0.3, cam.position.y * 0.98, -20);
      for (const h of hojas) h.m.position.y = h.y + (reduce ? 0 : Math.sin(t * h.v + h.f) * 0.35);
      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      texturas.forEach((x) => x.dispose());
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="fondo3d" aria-hidden="true" />;
}
