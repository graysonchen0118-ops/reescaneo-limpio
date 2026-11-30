"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { AZURE, RAIZ, WWW } from "@/lib/muestra";
import type { Cadena } from "@/lib/tipos";
import { damp, distanciaPara, labelTexture, mount, softShadow, solido } from "./kit";

const COLOR = { bien: 0x12a08c, copia: 0xd98a24, lento: 0xd98a24, error: 0xcf4259 } as const;
const corto = (c: Cadena) => `${c.esquema}://${c.nombre === WWW ? "www" : c.nombre === RAIZ ? "sin www" : c.nombre === AZURE ? "azure" : c.nombre}`;

/** Seis caminos, uno por dirección: cada poste es un salto y la puerta del fondo es el dominio correcto. */
export default function RutasEscena({ cadenas, marcada }: { cadenas: Cadena[]; marcada: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef({ cadenas, marcada, v: 0 });
  if (vivo.current.cadenas !== cadenas) vivo.current = { cadenas, marcada, v: vivo.current.v + 1 };
  else vivo.current.marcada = marcada;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, reduce } = st;
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9d3d6, st.fisico ? 1.2 : 2.4));
    const sol = new THREE.DirectionalLight(0xfff4e3, st.fisico ? 1.5 : 1.9);
    sol.position.set(4, 9, 6);
    scene.add(sol);
    const mundo = new THREE.Group();
    scene.add(mundo);

    const piso = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.3, 8.4), solido(st, 0xdfeaec, { rough: 0.7, clear: 0.1 }));
    piso.position.y = -0.28;
    mundo.add(piso);
    const sombra = softShadow(19, 12, 0.3);
    sombra.position.y = -0.55;
    mundo.add(sombra);

    // la puerta del dominio correcto
    const puerta = new THREE.Group();
    const pilar = new THREE.BoxGeometry(0.34, 2.5, 0.34);
    const verde = solido(st, 0x0b7a75, { rough: 0.3, clear: 0.8 });
    for (const z of [-3.5, 3.5]) {
      const m = new THREE.Mesh(pilar, verde);
      m.position.set(0, 1.12, z);
      puerta.add(m);
    }
    const dintel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 7.6), verde);
    dintel.position.y = 2.5;
    puerta.add(dintel);
    const cartel = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 0.92),
      new THREE.MeshBasicMaterial({ map: labelTexture("https://www", { bg: "#0b7a75", color: "#ffffff", w: 512, h: 102, size: 60, radius: 16 }), transparent: true }),
    );
    cartel.position.set(-0.6, 3.15, 0);
    cartel.rotation.y = -0.5;
    puerta.add(cartel);
    puerta.position.x = 5.9;
    mundo.add(puerta);

    let grupo = new THREE.Group();
    mundo.add(grupo);
    type Carril = { camino: THREE.Vector3[]; bultos: THREE.Mesh[]; mat: THREE.Material; origen: string; luz: THREE.MeshBasicMaterial; error: boolean; tope: THREE.Object3D | null };
    let carriles: Carril[] = [];
    let visto = -1;
    let entra = 0;

    const limpia = (g: THREE.Group) =>
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => {
          (x as THREE.MeshBasicMaterial).map?.dispose();
          x.dispose();
        });
      });

    const armar = (lista: Cadena[]) => {
      mundo.remove(grupo);
      limpia(grupo);
      grupo = new THREE.Group();
      carriles = [];
      lista.forEach((c, i) => {
        const z = -3 + i * 1.2;
        const color = COLOR[c.resultado];
        const pasos = c.saltos.length;
        const fin = c.resultado === "bien" ? 5.9 : c.resultado === "error" ? 1.1 + pasos * 0.5 : 4.1;
        const x0 = -4.9;
        const luz = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
        const via = new THREE.Mesh(new THREE.BoxGeometry(fin - x0, 0.06, 0.2), luz);
        via.position.set((fin + x0) / 2, -0.08, z);
        grupo.add(via);
        const inicio = new THREE.Mesh(
          new THREE.PlaneGeometry(1.95, 0.56),
          new THREE.MeshBasicMaterial({ map: labelTexture(corto(c), { bg: "#ffffff", color: "#0d2530", w: 360, h: 104, size: 40, radius: 24, border: "#c6d6db" }), transparent: true }),
        );
        inicio.position.set(x0 - 0.85, 0.42, z);
        inicio.rotation.set(-0.5, 0, 0);
        grupo.add(inicio);
        // un poste por salto intermedio
        for (let s = 0; s < pasos - 1; s++) {
          const x = x0 + ((fin - x0) * (s + 1)) / pasos;
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.74, 14), solido(st, 0xffffff, { rough: 0.3 }));
          p.position.set(x, 0.24, z);
          const b = new THREE.Mesh(
            new THREE.PlaneGeometry(0.72, 0.4),
            new THREE.MeshBasicMaterial({ map: labelTexture(String(c.saltos[s].codigo ?? ""), { bg: c.saltos[s + 1].url.startsWith("https") ? "#0b7a75" : "#c8761a", color: "#ffffff", w: 160, h: 88, size: 48, radius: 20 }), transparent: true }),
          );
          b.position.set(x, 0.86, z);
          b.rotation.x = -0.4;
          grupo.add(p, b);
        }
        let tope: THREE.Object3D | null = null;
        if (c.resultado === "error") {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 0.86), solido(st, 0xcf4259, { rough: 0.4 }));
          m.position.set(fin, 0.34, z);
          grupo.add(m);
          tope = m;
        } else if (c.resultado !== "bien") {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.62, 0.8), solido(st, 0xd98a24, { rough: 0.5 }));
          m.position.set(fin, 0.18, z);
          grupo.add(m);
          tope = m;
        }
        const geo = new THREE.BoxGeometry(0.34, 0.3, 0.34);
        const mat = solido(st, color, { rough: 0.3, clear: 0.8 });
        const bultos = [0, 1].map((k) => {
          const m = new THREE.Mesh(geo, mat);
          m.userData.k = k * 0.5 + i * 0.11;
          grupo.add(m);
          return m;
        });
        carriles.push({ camino: [new THREE.Vector3(x0, 0.12, z), new THREE.Vector3(fin - (c.resultado === "bien" ? -0.5 : 0.5), 0.12, z)], bultos, mat, origen: c.origen, luz, error: c.resultado === "error", tope });
      });
      mundo.add(grupo);
      entra = 0;
    };

    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      const dist = distanciaPara(cam, 16.6, 7.6) + 2.5;
      cam.position.set(-dist * 0.2, dist * 0.6, dist * 0.78);
      cam.lookAt(0, 0.5, 0);
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);

    const puntero = { x: 0 };
    const mover = (ev: PointerEvent) => (puntero.x = (ev.clientX / window.innerWidth) * 2 - 1);
    window.addEventListener("pointermove", mover, { passive: true });

    st.loop((dt, t) => {
      const v = vivo.current;
      if (v.v !== visto) {
        visto = v.v;
        armar(v.cadenas);
      }
      entra = damp(entra, 1, 4, dt);
      grupo.scale.set(1, Math.max(0.02, entra), 1);
      mundo.rotation.y = damp(mundo.rotation.y, puntero.x * 0.12, 3, dt);
      for (const c of carriles) {
        const elegido = v.marcada === null || v.marcada === c.origen;
        c.luz.opacity = damp(c.luz.opacity, elegido ? 0.9 : 0.18, 6, dt);
        for (const b of c.bultos) {
          const k = reduce ? 0.6 : (t * 0.16 + b.userData.k) % 1;
          b.position.lerpVectors(c.camino[0], c.camino[1], k);
          b.position.y += Math.abs(Math.sin(k * Math.PI * 6)) * 0.07;
          b.visible = elegido;
          const borde = c.error && k > 0.9 ? 1 - (k - 0.9) * 7 : 1;
          b.scale.setScalar(Math.max(0.2, borde));
        }
        if (c.tope && c.error && !reduce) c.tope.rotation.z = Math.sin(t * 5) * 0.03;
      }
      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="escena3d escena-rutas" aria-hidden="true" data-escena="rutas" />;
}
