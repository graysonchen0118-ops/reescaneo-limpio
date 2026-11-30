import { direccion, rutaDe } from "./muestra";
import type { Aviso, Config, Destino, Respuesta } from "./tipos";

/** Escucha lo que cuenta el sitio de muestra desde un marco propio (mismo origen, misma ventana). */
export function escuchar(ventana: () => Window | null | undefined, fn: (a: Aviso) => void) {
  const f = (ev: MessageEvent) => {
    const a = ev.data as Aviso | undefined;
    if (!a || a.muestra !== true || ev.origin !== location.origin || ev.source !== ventana()) return;
    fn(a);
  };
  window.addEventListener("message", f);
  return () => window.removeEventListener("message", f);
}

/** Abre una página en el marco y junta todos los avisos del navegador hasta que se calma. */
export function visitar(marco: HTMLIFrameElement, url: string, calma = 900, tope = 8000): Promise<Aviso[]> {
  return new Promise((listo) => {
    const avisos: Aviso[] = [];
    let quieto: ReturnType<typeof setTimeout> | undefined;
    const fin = () => {
      clearTimeout(quieto);
      clearTimeout(maximo);
      parar();
      listo(avisos);
    };
    const maximo = setTimeout(fin, tope);
    let cargada = false;
    const parar = escuchar(
      () => marco.contentWindow,
      (a) => {
        avisos.push(a);
        if (a.tipo === "cargada") cargada = true;
        if (cargada) {
          clearTimeout(quieto);
          quieto = setTimeout(fin, calma);
        }
      },
    );
    marco.src = url;
  });
}

/** Le pide algo al sitio de muestra y espera la respuesta, o null si nunca llega. */
export function pedir(marco: HTMLIFrameElement, orden: Record<string, string>, tipo: Aviso["tipo"], tope = 2600): Promise<Aviso | null> {
  return new Promise((listo) => {
    const reloj = setTimeout(() => {
      parar();
      listo(null);
    }, tope);
    const parar = escuchar(
      () => marco.contentWindow,
      (a) => {
        if (a.tipo !== tipo) return;
        clearTimeout(reloj);
        parar();
        listo(a);
      },
    );
    marco.contentWindow?.postMessage(orden, location.origin);
  });
}

/** Lee la respuesta real del servidor: código de estado y encabezados. */
export async function leer(destino: Destino, cfg: Config): Promise<Respuesta> {
  const r = await fetch(direccion(destino, cfg), { cache: "no-store" });
  const cuerpo = await r.text();
  return { destino, ruta: rutaDe(destino), estado: r.status, encabezados: Object.fromEntries(r.headers.entries()), propia404: cuerpo.includes('data-propia="404"') };
}
