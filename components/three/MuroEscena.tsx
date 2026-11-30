"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { EstadoHallazgo } from "@/lib/tipos";
import { damp, distanciaPara, mount, softShadow, solido } from "./kit";

const CARA: Record<EstadoHallazgo, number> = { abierto: 0xe5556a, listo: 0xf2a33c, cerrado: 0x2bd3b4, aceptado: 0x8fa6ad };

/** Cada hallazgo es una ficha del muro. El lector pasa de punta a punta y da vuelta las que ya están en orden. */
export default function MuroEscena({ fichas, progreso }: { fichas: EstadoHallazgo[]; progreso: number | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef({ fichas, progreso });
  vivo.current = { fichas, progreso };
  const total = fichas.length;

  useEffect(() => {
    const el = ref.current;
    if (!el || total === 0) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, reduce } = st;
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    scene.add(new THREE.HemisphereLight(0xe9fbff, 0x0b2a33, st.fisico ? 1 : 2));
    const sol = new THREE.DirectionalLight(0xfff0da, st.fisico ? 1.7 : 2.2);
    sol.position.set(-3, 6, 9);
    scene.add(sol);
    const muro = new THREE.Group();
    scene.add(muro);

    const filas = 4;
    const cols = Math.ceil(total / filas);
    const radio = Math.max(9, cols * 1.1);
    const paso = 1.16 / radio;
    const geo = new THREE.BoxGeometry(0.98, 0.66, 0.14);
    const malla = new THREE.InstancedMesh(geo, solido(st, 0xffffff, { rough: 0.3, clear: 0.7 }), total);
    malla.frustumCulled = false;
    muro.add(malla);
    const sombra = softShadow(cols * 1.4, 5, 0.5);
    sombra.position.set(0, -2, 0.4);
    muro.add(sombra);

    const lector = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 4.3, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }),
    );
    const haz = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.1), new THREE.MeshBasicMaterial({ color: 0x8ff5e2, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    muro.add(lector, haz);

    const datos = Array.from({ length: total }, (_, i) => {
      const col = Math.floor(i / filas);
      const ang = (col - (cols - 1) / 2) * paso;
      const c = new THREE.Color(CARA[fichas[i] ?? "abierto"]);
      return { ang, y: ((filas - 1) / 2 - (i % filas)) * 0.82, giro: 0, meta: 0, color: c, dest: fichas[i], x: col / Math.max(1, cols - 1) };
    });
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eu = new THREE.Euler();
    const pos = new THREE.Vector3();
    const uno = new THREE.Vector3(1, 1, 1);
    const tinta = new THREE.Color();

    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      const dist = distanciaPara(cam, cols * 1.2 + 0.8, 4.4) + 1.6;
      cam.position.set(0, 0.5, dist);
      cam.lookAt(0, -0.05, 0);
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);

    const puntero = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      puntero.x = (ev.clientX / window.innerWidth) * 2 - 1;
      puntero.y = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    let luz = 0;
    let px = 0;

    st.loop((dt, t) => {
      const v = vivo.current;
      muro.rotation.y = damp(muro.rotation.y, puntero.x * 0.14, 3, dt);
      muro.rotation.x = damp(muro.rotation.x, puntero.y * 0.05, 3, dt);
      const leyendo = v.progreso !== null;
      luz = damp(luz, leyendo ? 1 : 0, 5, dt);
      px = leyendo ? damp(px, v.progreso ?? 0, 6, dt) : 0;
      const angL = (px * (cols - 1) - (cols - 1) / 2) * paso;
      lector.position.set(Math.sin(angL) * (radio - 0.9), 0, (1 - Math.cos(angL)) * radio + 0.9);
      haz.position.set(lector.position.x, 0, lector.position.z - 0.45);
      (lector.material as THREE.MeshBasicMaterial).opacity = luz;
      (haz.material as THREE.MeshBasicMaterial).opacity = luz * 0.34;

      for (let i = 0; i < total; i++) {
        const d = datos[i];
        const e = v.fichas[i] ?? "abierto";
        if (e !== d.dest) {
          d.dest = e;
          d.meta += Math.PI * 2;
        }
        d.giro = damp(d.giro, d.meta, 5, dt);
        tinta.set(CARA[e]);
        d.color.lerp(tinta, 1 - Math.exp(-5 * dt));
        const ola = reduce ? 0 : Math.sin(t * 0.8 + d.ang * 14 + d.y) * 0.03;
        const cerca = leyendo ? Math.max(0, 1 - Math.abs(d.x - px) * 9) : 0;
        pos.set(Math.sin(d.ang) * radio, d.y + ola, (1 - Math.cos(d.ang)) * radio + cerca * 0.35);
        eu.set(0, -d.ang * 0.9 + d.giro, 0);
        q.setFromEuler(eu);
        m.compose(pos, q, uno);
        malla.setMatrixAt(i, m);
        malla.setColorAt(i, d.color);
      }
      malla.instanceMatrix.needsUpdate = true;
      if (malla.instanceColor) malla.instanceColor.needsUpdate = true;
      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      malla.dispose();
      st.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  return <div ref={ref} className="escena3d escena-muro" aria-hidden="true" data-escena="muro" />;
}
