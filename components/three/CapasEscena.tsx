"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { FOTOS, foto } from "@/lib/fotos";
import type { IdRecurso, ModoCsp } from "@/lib/tipos";
import { cargar, damp, distanciaPara, mount, softShadow, solido } from "./kit";

export type EstadoCapa = "ok" | "avisa" | "bloqueado" | "fuera";
export type Intruso = "afuera" | "adentro" | "frenado";

interface Props {
  estados: Partial<Record<IdRecurso, EstadoCapa>>;
  modo: ModoCsp;
  intruso?: Intruso;
  /** en la portada la escena se corre a la derecha del título */
  corrida?: boolean;
  clase?: string;
}

const COLOR: Record<EstadoCapa, number> = { ok: 0x2bd3b4, avisa: 0xf2a33c, bloqueado: 0xe5556a, fuera: 0x6d8791 };
const HOJA: Record<ModoCsp, number> = { no: 0x6d8791, estricta: 0xe5556a, abierta: 0x8fa6ad, informe: 0xf2a33c, medida: 0x2bd3b4 };

type Pintor = (g: CanvasRenderingContext2D, w: number, h: number) => void;

function lienzo(w: number, h: number, pinta: Pintor) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = Math.round((320 * h) / w);
  const g = c.getContext("2d")!;
  pinta(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const caja = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) => {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};

const PAPEL = "#fbf8f3";
const LADRILLO = "#a8431f";

const PIEZAS: { id: IdRecurso; x: number; y: number; w: number; h: number; z: number; foto?: string; pinta?: Pintor }[] = [
  { id: "estilo", x: 0, y: 1.62, w: 3.7, h: 1.45, z: 0.45, foto: foto(FOTOS.patagonia, 740, 290) },
  {
    id: "tipografia",
    x: -1.1,
    y: 1.95,
    w: 1.25,
    h: 0.66,
    z: 1.5,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, 18, "#ffffff");
      g.fillStyle = "#23201b";
      g.font = `800 ${h * 0.7}px Georgia, serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("Aa", w / 2, h / 2 + 4);
    },
  },
  {
    id: "letras",
    x: 0.75,
    y: 1.3,
    w: 1.75,
    h: 0.42,
    z: 1.95,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, 14, "#ffffff");
      g.fillStyle = LADRILLO;
      g.font = `700 ${h * 0.5}px sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("a b c d e f g", w / 2, h / 2 + 2);
    },
  },
  {
    id: "contador",
    x: -1.02,
    y: 0.42,
    w: 1.6,
    h: 0.72,
    z: 1.35,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, 18, "#23201b");
      g.fillStyle = "#ffb37a";
      g.font = `800 ${h * 0.46}px sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("12.480", w / 2, h * 0.42);
      caja(g, w * 0.25, h * 0.74, w * 0.5, h * 0.08, 5, "rgba(255,255,255,0.55)");
    },
  },
  { id: "fotos", x: 0.98, y: 0.3, w: 1.62, h: 1.0, z: 1.0, foto: foto(FOTOS.blanco, 420, 260) },
  {
    id: "formulario",
    x: -0.98,
    y: -1.08,
    w: 1.72,
    h: 1.72,
    z: 2.25,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, 20, PAPEL);
      caja(g, w * 0.09, h * 0.1, w * 0.36, h * 0.06, 6, "#5a5348");
      caja(g, w * 0.09, h * 0.2, w * 0.82, h * 0.14, 10, "#e6dac6");
      caja(g, w * 0.09, h * 0.42, w * 0.5, h * 0.06, 6, "#5a5348");
      caja(g, w * 0.09, h * 0.52, w * 0.82, h * 0.2, 10, "#e6dac6");
      caja(g, w * 0.09, h * 0.8, w * 0.48, h * 0.13, 12, LADRILLO);
    },
  },
  {
    id: "mapa",
    x: 1.0,
    y: -0.92,
    w: 1.58,
    h: 1.08,
    z: 1.6,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, 18, "#dfe8d2");
      g.strokeStyle = "#ffffff";
      g.lineWidth = 11;
      for (const [a, b, c2, d] of [
        [0, h * 0.3, w, h * 0.52],
        [w * 0.3, 0, w * 0.2, h],
        [w * 0.66, 0, w * 0.82, h],
      ]) {
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c2, d);
        g.stroke();
      }
      g.fillStyle = "#9cc7d8";
      g.beginPath();
      g.moveTo(w * 0.9, 0);
      g.quadraticCurveTo(w * 0.76, h * 0.5, w, h);
      g.lineTo(w, 0);
      g.fill();
      g.fillStyle = LADRILLO;
      g.beginPath();
      g.arc(w * 0.46, h * 0.42, 17, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(w * 0.46 - 15, h * 0.46);
      g.lineTo(w * 0.46 + 15, h * 0.46);
      g.lineTo(w * 0.46, h * 0.64);
      g.fill();
    },
  },
  {
    id: "medicion",
    x: 1.12,
    y: -2.02,
    w: 1.2,
    h: 0.74,
    z: 2.55,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, 18, "#12333c");
      [0.3, 0.5, 0.4, 0.66, 0.8].forEach((v, i) => caja(g, w * (0.12 + i * 0.16), h * (0.88 - v * 0.72), w * 0.1, h * v * 0.72, 5, i === 4 ? "#2bd3b4" : "#7fb7b0"));
    },
  },
  {
    id: "puestos",
    x: -0.98,
    y: -2.42,
    w: 1.5,
    h: 0.42,
    z: 1.2,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, 22, LADRILLO);
      caja(g, w * 0.2, h * 0.4, w * 0.6, h * 0.2, 8, "#ffe9dc");
    },
  },
  {
    id: "chat",
    x: 1.95,
    y: -2.75,
    w: 0.62,
    h: 0.62,
    z: 3.0,
    pinta: (g, w, h) => {
      caja(g, 0, 0, w, h, w / 2, "#6a7f8c");
      caja(g, w * 0.22, h * 0.28, w * 0.56, h * 0.34, 24, "#ffffff");
      g.beginPath();
      g.moveTo(w * 0.34, h * 0.58);
      g.lineTo(w * 0.34, h * 0.78);
      g.lineTo(w * 0.54, h * 0.58);
      g.fill();
    },
  },
];

/** El sitio de muestra desarmado en capas: cada recurso es una placa y la política es la hoja que lo recorre. */
export default function CapasEscena({ estados, modo, intruso = "afuera", corrida = false, clase = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef({ estados, modo, intruso });
  vivo.current = { estados, modo, intruso };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, small, reduce } = st;
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    scene.add(new THREE.HemisphereLight(0xe8fbff, 0x0b2a33, st.fisico ? 1.1 : 2.1));
    const sol = new THREE.DirectionalLight(0xfff1dd, st.fisico ? 1.6 : 2.2);
    sol.position.set(5, 7, 9);
    scene.add(sol);

    const grupo = new THREE.Group();
    scene.add(grupo);

    // la página base, como una ventana de navegador
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.5, 6.4, 0.14), solido(st, 0x123a45, { rough: 0.3, clear: 0.8 }));
    grupo.add(base);
    const barra = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 0.44),
      new THREE.MeshBasicMaterial({
        map: lienzo(4.5, 0.44, (g, w, h) => {
          g.fillStyle = "#1c5160";
          g.fillRect(0, 0, w, h);
          ["#e5556a", "#f2a33c", "#2bd3b4"].forEach((c, i) => {
            g.fillStyle = c;
            g.beginPath();
            g.arc(14 + i * 14, h / 2, 4.2, 0, 7);
            g.fill();
          });
          caja(g, 62, h * 0.24, w - 80, h * 0.52, 7, "#0f313b");
        }),
      }),
    );
    barra.position.set(0, 2.98, 0.08);
    grupo.add(barra);
    const sombra = softShadow(9, 6, 0.5);
    sombra.position.set(0, -3.75, 1);
    grupo.add(sombra);

    const placas = PIEZAS.map((p, i) => {
      const g = new THREE.Group();
      const lado = solido(st, 0xe9f2f3, { rough: 0.35, clear: 0.6 });
      const frente = new THREE.MeshBasicMaterial({ color: 0xffffff });
      if (p.pinta) frente.map = lienzo(p.w, p.h, p.pinta);
      if (p.foto) {
        frente.color.set(0x58707a);
        cargar(p.foto, (t) => {
          frente.map = t;
          frente.color.set(0xffffff);
          frente.needsUpdate = true;
        });
      }
      const geo = new THREE.BoxGeometry(p.w, p.h, 0.09);
      const cuerpo = new THREE.Mesh(geo, [lado, lado, lado, lado, frente, lado]);
      const borde = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(p.w + 0.08, p.h + 0.08, 0.13)), new THREE.LineBasicMaterial({ color: COLOR.ok, transparent: true, opacity: 0.9 }));
      // la marca de aviso: un triángulo que aparece en modo informe
      const aviso = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.27, 3), solido(st, COLOR.avisa, { emissive: 0x7a4300 }));
      aviso.position.set(p.w / 2 - 0.06, p.h / 2 + 0.1, 0.16);
      aviso.scale.setScalar(0.001);
      g.add(cuerpo, borde, aviso);
      g.position.set(p.x, p.y, p.z);
      grupo.add(g);
      const hilo = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p.x, p.y, 0.08), new THREE.Vector3(p.x, p.y, p.z)]),
        new THREE.LineBasicMaterial({ color: 0x8fd6cf, transparent: true, opacity: 0.35 }),
      );
      grupo.add(hilo);
      return { p, g, borde: borde.material as THREE.LineBasicMaterial, frente, aviso, hilo: hilo.material as THREE.LineBasicMaterial, lado: p.x >= 0 ? 1 : -1, f: i * 0.9, k: 0, esc: 1 };
    });

    // la hoja de la política
    const hojaMat = new THREE.MeshBasicMaterial({
      map: lienzo(5.2, 6.9, (g, w, h) => {
        g.fillStyle = "rgba(255,255,255,0.28)";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(255,255,255,0.95)";
        g.lineWidth = 5;
        g.strokeRect(3, 3, w - 6, h - 6);
        for (let i = 0; i < 9; i++) caja(g, 20, 26 + i * 44, 60 + ((i * 67) % 190), 9, 5, "rgba(255,255,255,0.55)");
      }),
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hoja = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 6.9), hojaMat);
    hoja.renderOrder = 3;
    grupo.add(hoja);

    // el script ajeno
    const ajenoFrente = new THREE.MeshBasicMaterial({
      map: lienzo(1.25, 0.8, (g, w, h) => {
        caja(g, 0, 0, w, h, 16, "#4a0f1e");
        g.fillStyle = "#ff9db0";
        g.font = "700 46px ui-monospace, monospace";
        g.fillText("<script>", 34, 78);
        caja(g, 34, 108, 180, 14, 6, "#c2405a");
        caja(g, 34, 138, 120, 14, 6, "#c2405a");
      }),
    });
    const rojo = solido(st, 0x8e2036);
    const ajeno = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.8, 0.12), [rojo, rojo, rojo, rojo, ajenoFrente, rojo]);
    ajeno.position.set(-4.4, 0.6, 5.4);
    grupo.add(ajeno);

    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      const ancho = corrida && w > 980 ? 13.2 : 7.6;
      const dist = distanciaPara(cam, ancho, corrida ? 8.9 : 7.5) + (corrida ? 2 : 1.6);
      cam.position.set(0, 0.35, dist);
      if (corrida && w > 980) cam.setViewOffset(w, h, -w * 0.235, 0, w, h);
      else cam.clearViewOffset();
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
    const cur = { x: 0, y: 0, s: 0 };
    const meta = new THREE.Color();
    const gris = new THREE.Color(0x7d5560);
    const blanco = new THREE.Color(0xffffff);
    let fase = 0;

    st.loop((dt, t) => {
      const v = vivo.current;
      cur.x = damp(cur.x, puntero.x, 3, dt);
      cur.y = damp(cur.y, puntero.y, 3, dt);
      cur.s = damp(cur.s, corrida ? window.scrollY : 0, 5, dt);
      grupo.rotation.y = -0.62 + cur.x * 0.16 + cur.s * 0.0005 + (reduce ? 0 : Math.sin(t * 0.35) * 0.04);
      grupo.rotation.x = 0.1 + cur.y * 0.07;
      grupo.position.y = -0.05 + cur.s * 0.0012;

      for (const pl of placas) {
        const e = v.estados[pl.p.id] ?? "ok";
        const cae = e === "bloqueado" ? 1 : 0;
        pl.k = damp(pl.k, cae, 4.5, dt);
        pl.esc = damp(pl.esc, e === "fuera" ? 0.001 : 1, 5, dt);
        const flota = reduce ? 0 : Math.sin(t * 0.9 + pl.f) * 0.045;
        pl.g.position.set(pl.p.x + pl.lado * pl.k * 1.25, pl.p.y - pl.k * 0.75 + flota, pl.p.z + pl.k * 0.9);
        pl.g.rotation.z = -pl.lado * pl.k * 0.5;
        pl.g.rotation.x = pl.k * 0.35;
        pl.g.scale.setScalar(pl.esc);
        meta.set(COLOR[e]);
        pl.borde.color.lerp(meta, 1 - Math.exp(-6 * dt));
        if (pl.frente.map) pl.frente.color.lerp(cae ? gris : blanco, 1 - Math.exp(-5 * dt));
        pl.hilo.opacity = 0.35 * (1 - pl.k) * pl.esc;
        const s = damp(pl.aviso.scale.x, e === "avisa" ? 1 : 0.001, 6, dt);
        pl.aviso.scale.setScalar(s);
        if (!reduce) pl.aviso.rotation.y += dt * 1.8;
      }

      fase = (fase + (reduce ? 0 : dt) * 0.2) % 1;
      const ida = fase < 0.5 ? fase * 2 : 2 - fase * 2;
      const suave = ida * ida * (3 - 2 * ida);
      hoja.position.z = reduce ? 3.7 : 4.1 - suave * 3.75;
      meta.set(HOJA[v.modo]);
      hojaMat.color.lerp(meta, 1 - Math.exp(-5 * dt));
      hojaMat.opacity = damp(hojaMat.opacity, v.modo === "no" ? 0 : v.modo === "abierta" ? 0.16 : 0.42, 5, dt);

      const i = v.intruso;
      const ax = i === "adentro" ? 0.1 : i === "frenado" ? -3.6 : -3.3;
      const ay = i === "adentro" ? 0.25 : i === "frenado" ? -1.9 : 0.55;
      const az = i === "adentro" ? 3.1 : i === "frenado" ? 4.6 : 4.2;
      ajeno.position.set(damp(ajeno.position.x, ax, 4, dt), damp(ajeno.position.y, ay + (reduce ? 0 : Math.sin(t * 1.1) * 0.06), 4, dt), damp(ajeno.position.z, az, 4, dt));
      ajeno.rotation.z = damp(ajeno.rotation.z, i === "frenado" ? 0.7 : i === "adentro" ? -0.05 : 0.12, 4, dt);
      const esc = damp(ajeno.scale.x, i === "frenado" ? 0.75 : 1, 4, dt);
      ajeno.scale.setScalar(esc);

      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, [corrida]);

  return <div ref={ref} className={`escena3d ${clase}`} aria-hidden="true" data-escena="capas" />;
}
