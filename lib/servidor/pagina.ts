import { CHAT_URL, COD_ESTILO, COD_FORMULARIO, COD_MEDICION, COD_PUESTOS, CONTADOR_SRI, CONTADOR_URL, EMPRESA, PAGINAS, aConsulta, tituloDe } from "@/lib/muestra";
import type { Config, Destino } from "@/lib/tipos";

const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const foto = (id: string, w: number, h: number) => attr(`https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=75`);
const img = (id: string, alt: string, w = 560, h = 360) => `<img src="${foto(id, w, h)}" alt="${alt}" width="${w}" height="${h}">`;

const F = {
  chalten: "1557481457-d8e8ca4cd404",
  salinas: "1763110803995-0ed3438ebfc3",
  puente: "1532665469716-ef45431df414",
  monumento: "1663851753121-abd417bfb0b3",
  cordoba: "1699375220213-a444c2edcb50",
  baires: "1495317823589-e67efe1524b0",
  deposito: "1689942010216-dc412bb1e7a9",
  pasillo: "1749244768351-2726dc23d26c",
  blanco: "1695222833131-54ee679ae8e5",
};

function cuerpo(d: Destino, c: Config): string {
  const es = (id: "formulario" | "puestos" | "estilo", v: string) => c.decisiones[id] === v;
  switch (d) {
    case "inicio":
      return `
<section class="portada${es("estilo", "archivo") ? " portada-foto" : ""}"${es("estilo", "archivo") ? "" : ` style="${attr(COD_ESTILO)}"`}>
  <div><p class="antetitulo">Transporte de cargas desde Rosario</p><h1>Su carga cruza el país y usted sabe dónde está</h1><a class="boton" href="${enlace("contacto", c)}">Pedir cotización</a></div>
</section>
<section class="cifras">
  <div><b data-cifra="12480">0</b><span>viajes el último año</span></div>
  <div><b data-cifra="96">0</b><span>camiones en ruta</span></div>
  <div><b data-cifra="23">0</b><span>provincias</span></div>
</section>
<section class="fila">${[
        [F.blanco, "Camión blanco en la ruta", "Carga completa"],
        [F.deposito, "Depósito con estanterías altas", "Depósito y fraccionado"],
        [F.chalten, "Ruta patagónica frente a la cordillera", "Patagonia todo el año"],
      ]
        .map(([f, a, t]) => `<figure>${img(f, a)}<figcaption>${t}</figcaption></figure>`)
        .join("")}</section>`;
    case "servicios":
      return `<section class="bloque"><h1>Servicios</h1><p>Retiro en planta, depósito en Rosario y entrega con turno en todo el país.</p></section>
<section class="fila">${[
        [F.pasillo, "Pasillo de un depósito", "Consolidado"],
        [F.baires, "Plaza de Mayo, Buenos Aires", "Diario a Buenos Aires"],
        [F.salinas, "Ruta recta sobre las salinas", "Norte y puna"],
      ]
        .map(([f, a, t]) => `<figure>${img(f, a)}<figcaption>${t}</figcaption></figure>`)
        .join("")}</section>`;
    case "flota":
      return `<section class="bloque"><h1>Flota</h1><p>96 unidades con seguimiento y mantenimiento propio.</p></section>
<section class="fila">${[
        [F.blanco, "Camión blanco en la ruta", "Furgón cerrado"],
        [F.chalten, "Ruta patagónica frente a la cordillera", "Rutas del sur"],
        [F.salinas, "Ruta recta sobre las salinas", "Rutas del norte"],
      ]
        .map(([f, a, t]) => `<figure>${img(f, a)}<figcaption>${t}</figcaption></figure>`)
        .join("")}</section>`;
    case "sucursales":
      return `<section class="bloque"><h1>Sucursales</h1><p>La central está en Rosario, sobre el acceso al puente.</p></section>
<iframe class="mapa" title="Mapa de la central en Rosario" src="${attr("https://www.openstreetmap.org/export/embed.html?bbox=-60.74,-32.99,-60.58,-32.87&layer=mapnik")}"></iframe>
<section class="fila">${[
        [F.puente, "Puente Rosario Victoria", "Rosario"],
        [F.cordoba, "Edificio en Córdoba capital", "Córdoba"],
        [F.baires, "Plaza de Mayo, Buenos Aires", "Buenos Aires"],
      ]
        .map(([f, a, t]) => `<figure>${img(f, a)}<figcaption>${t}</figcaption></figure>`)
        .join("")}</section>`;
    case "contacto":
      return `<section class="bloque"><h1>Contacto</h1><p>Escríbanos y le responde una persona de Rosario. Teléfono: <b data-telefono>(0341) 555 0142</b></p></section>
<form id="consulta" class="formulario"${es("formulario", "archivo") ? "" : ` onsubmit="${COD_FORMULARIO}"`}>
  ${ocultos(c)}
  <label>Nombre<input id="f-nombre" autocomplete="off" maxlength="60"></label>
  <label>Qué necesita transportar<textarea id="f-texto" rows="3" maxlength="240"></textarea></label>
  <button class="boton" type="submit">Enviar consulta</button>
  <p id="f-estado" role="status"></p>
</form>${es("formulario", "archivo") ? '\n<script src="/muestra/formulario.js"></script>' : ""}`;
    case "trabajar":
      return `<section class="bloque"><h1>Trabajar acá</h1><p>Buscamos choferes y personal de depósito en Rosario y Córdoba.</p>
<button id="ver-puestos" class="boton" type="button"${es("puestos", "archivo") ? "" : ` onclick="${COD_PUESTOS}"`}>Ver puestos abiertos</button>
<ul id="puestos" hidden><li>Chofer de larga distancia, Rosario</li><li>Autoelevadorista, turno noche, Córdoba</li><li>Tráfico y despacho, Rosario</li></ul></section>
<section class="fila"><figure>${img(F.monumento, "Monumento a la Bandera, Rosario")}<figcaption>Rosario, la central</figcaption></figure><figure>${img(F.deposito, "Depósito con estanterías altas")}<figcaption>Depósito de Córdoba</figcaption></figure></section>${es("puestos", "archivo") ? '\n<script src="/muestra/puestos.js"></script>' : ""}`;
    default:
      return `<section class="bloque perdida" data-propia="404"><h1>Esa página no está</h1><p>Puede que haya cambiado de lugar. Desde acá puede volver al inicio o escribirnos.</p><a class="boton" href="${enlace("inicio", c)}">Ir al inicio</a> <a class="boton boton-claro" href="${enlace("contacto", c)}">Contacto</a></section>`;
  }
}

const enlace = (d: string, c: Config) => attr(`/sitio/${d}?${aConsulta(c)}`);

function ocultos(c: Config) {
  return [...new URLSearchParams(aConsulta(c))].map(([k, v]) => `<input type="hidden" name="${k}" value="${attr(v)}">`).join("");
}

export function html(d: Destino, c: Config): string {
  const de = (id: "medicion" | "chat", v: string) => c.decisiones[id] === v;
  return `<!doctype html>
<html lang="es-AR" data-pagina="${d}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
${c.marco === "meta" ? `<meta http-equiv="Content-Security-Policy" content="frame-ancestors 'self'">\n` : ""}<title>${tituloDe(d)} | ${EMPRESA}</title>
<script src="/muestra/testigo.js"></script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&amp;display=swap">
<link rel="stylesheet" href="/muestra/sitio.css">
<script src="${CONTADOR_URL}" integrity="${CONTADOR_SRI}" crossorigin="anonymous" defer></script>
<script src="/muestra/sitio.js" defer></script>
${de("chat", "fuera") ? "" : `<script src="${CHAT_URL}" async></script>\n`}</head>
<body>
<header><a class="marca" href="${enlace("inicio", c)}">Cargas <b>Ñandubay</b></a><nav>${PAGINAS.map((p) => `<a href="${enlace(p.id, c)}"${p.id === d ? ' aria-current="page"' : ""}>${p.titulo}</a>`).join("")}</nav></header>
<main>${cuerpo(d, c)}</main>
<footer>© 2026 ${EMPRESA}. Rosario, Santa Fe.</footer>
${de("medicion", "archivo") ? '<script src="/muestra/medicion.js"></script>' : `<script>${COD_MEDICION}</script>`}
</body>
</html>`;
}

/** La respuesta genérica de Azure: en inglés y, medido en sitios reales, sin ningún encabezado de seguridad. */
export const GENERICA = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>404: Not found</title></head>
<body><h1>404: Not Found</h1><p>Please check the URL and try again.</p></body></html>`;
