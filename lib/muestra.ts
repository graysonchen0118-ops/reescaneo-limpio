import type { Config, Decision, Destino, IdPagina, IdRecurso, Modo404, ModoCsp, ModoMarco, Recurso } from "./tipos";

/** El sitio de muestra y sus nombres. Los dominios .example están reservados y no llevan a ningún lado. */
export const EMPRESA = "Cargas Ñandubay";
export const RAIZ = "cargasnandubay.example";
export const WWW = `www.${RAIZ}`;
export const AZURE = "costa-mansa-0a1b2c3d4.7.azurestaticapps.net";

export const PAGINAS: { id: IdPagina; titulo: string; ruta: string }[] = [
  { id: "inicio", titulo: "Inicio", ruta: "/" },
  { id: "servicios", titulo: "Servicios", ruta: "/servicios" },
  { id: "flota", titulo: "Flota", ruta: "/flota" },
  { id: "sucursales", titulo: "Sucursales", ruta: "/sucursales" },
  { id: "contacto", titulo: "Contacto", ruta: "/contacto" },
  { id: "trabajar", titulo: "Trabajar acá", ruta: "/trabajar" },
];

export const rutaDe = (d: Destino) => (d === "inexistente" ? "/pagina-que-no-existe" : (PAGINAS.find((p) => p.id === d)?.ruta ?? "/"));
export const tituloDe = (d: Destino) => (d === "inexistente" ? "Página inexistente" : (PAGINAS.find((p) => p.id === d)?.titulo ?? d));

/* ---------- código escrito dentro del HTML, con su huella ---------- */

export const COD_MEDICION = 'window.top.postMessage({muestra:true,tipo:"visita",pagina:document.documentElement.dataset.pagina},location.origin);';
export const COD_FORMULARIO = "return enviarConsulta(this)";
export const COD_PUESTOS = "verPuestos()";
export const COD_ESTILO = "background-image:url(https://images.unsplash.com/photo-1548776729-e820047ca445?w=1400&h=640&fit=crop&q=75)";

export const HUELLAS: Partial<Record<IdRecurso, string>> = {
  medicion: "'sha256-U6s6fuS5lqc+Oc0oAPRDrxjai9bdc8vX5K9l+cGO6Dw='",
  formulario: "'sha256-kgQ1dtU5UbmvT1E2rJOK/XOp7LPeq2pAgTECc9I6UXA='",
  puestos: "'sha256-i4l+eTtg3b0oQjQ70IqJ+keD5oTjOn5wAmXWly1YJLI='",
  estilo: "'sha256-083mmAx2XT+yijxfnRakk7dj18a9MIcZbTmCURFaRYU='",
};

export const CONTADOR_URL = "https://cdn.jsdelivr.net/npm/countup.js@2.8.0/dist/countUp.umd.js";
export const CONTADOR_SRI = "sha384-DsT1q/+aTIkNUICSMoPHLh8RDdgN2BaPm3ThHPGAuETCIdf1vPGwFsoMy/SrKZ7W";
export const CHAT_URL = "https://widget.chat-anterior.example/cargar.js";

const ORIGEN = (motivo: string): Recurso["opciones"][number] => ({ id: "origen", texto: "Autorizar el origen", motivo });
const HUELLA = (motivo: string): Recurso["opciones"][number] => ({ id: "huella", texto: "Autorizar por huella", motivo });
const ARCHIVO = (motivo: string): Recurso["opciones"][number] => ({ id: "archivo", texto: "Pasar a un archivo", motivo });
const FUERA = (motivo: string): Recurso["opciones"][number] => ({ id: "fuera", texto: "Quitar del sitio", motivo });

export const RECURSOS: Recurso[] = [
  {
    id: "formulario",
    nombre: "Envío del formulario de contacto",
    detalle: "onsubmit escrito en la etiqueta del formulario",
    directiva: "script-src-attr",
    fuente: "código en la página",
    opciones: [
      ARCHIVO("El envío pasa a un archivo del sitio y la política queda sin excepciones. Es un cambio corto en el HTML."),
      HUELLA("No se toca el HTML, pero hay que sumar 'unsafe-hashes' y recalcular la huella si alguien edita esa línea."),
    ],
    recomendada: "archivo",
    sinEl: "La página se recarga y la consulta no sale. El visitante cree que la mandó.",
  },
  {
    id: "medicion",
    nombre: "Medición de visitas",
    detalle: "bloque <script> al final de cada página",
    directiva: "script-src-elem",
    fuente: "código en la página",
    opciones: [
      HUELLA("Corre solo ese bloque, letra por letra. Si alguien lo cambia, hay que actualizar la huella."),
      ARCHIVO("Queda en un archivo propio que 'self' ya permite."),
    ],
    recomendada: "huella",
    sinEl: "Las visitas dejan de contarse y el tablero cae a cero sin avisar.",
  },
  {
    id: "estilo",
    nombre: "Foto de portada",
    detalle: "style con la imagen de fondo en la etiqueta",
    directiva: "style-src-attr",
    fuente: "código en la página",
    opciones: [
      ARCHIVO("El fondo pasa a la hoja de estilos del sitio."),
      HUELLA("Se mantiene en el HTML, con 'unsafe-hashes' para ese estilo exacto."),
    ],
    recomendada: "archivo",
    sinEl: "La portada queda como un rectángulo liso, sin la foto.",
  },
  {
    id: "contador",
    nombre: "Números que suben en la portada",
    detalle: "biblioteca servida desde un CDN público",
    directiva: "script-src-elem",
    fuente: "cdn.jsdelivr.net",
    opciones: [ORIGEN("Se autoriza la carpeta exacta de esa versión. Autorizar todo el CDN dejaría entrar cualquier paquete que alguien publique ahí.")],
    recomendada: "origen",
    sinEl: "Los números de la portada se quedan en cero.",
  },
  {
    id: "tipografia",
    nombre: "Hoja de la tipografía",
    detalle: "hoja de estilos de Google Fonts",
    directiva: "style-src-elem",
    fuente: "fonts.googleapis.com",
    opciones: [ORIGEN("Solo hojas de estilo desde ese origen.")],
    recomendada: "origen",
    sinEl: "El sitio cambia a una letra genérica en todas las páginas.",
  },
  {
    id: "letras",
    nombre: "Archivos de la tipografía",
    detalle: "los archivos que pide la hoja anterior, en otro dominio",
    directiva: "font-src",
    fuente: "fonts.gstatic.com",
    opciones: [ORIGEN("La hoja sola no alcanza: los archivos salen de otro dominio. Si ya estaban en la caché, Chromium no avisa, por eso también se mira la lista de archivos cargados. En el sitio real, la prueba se repite en una ventana de incógnito.")],
    recomendada: "origen",
    sinEl: "La hoja carga, pero la letra no llega nunca.",
  },
  {
    id: "fotos",
    nombre: "Fotos de camiones y sucursales",
    detalle: "imágenes servidas desde otro dominio",
    directiva: "img-src",
    fuente: "images.unsplash.com",
    opciones: [ORIGEN("Solo imágenes desde ese origen, ningún script.")],
    recomendada: "origen",
    sinEl: "Los recuadros de las fotos quedan vacíos.",
  },
  {
    id: "mapa",
    nombre: "Mapa de sucursales",
    detalle: "mapa incrustado de OpenStreetMap",
    directiva: "frame-src",
    fuente: "www.openstreetmap.org",
    opciones: [ORIGEN("Se puede incrustar ese mapa y nada más.")],
    recomendada: "origen",
    sinEl: "Donde estaba el mapa aparece un recuadro de error.",
  },
  {
    id: "puestos",
    nombre: "Botón que muestra los puestos",
    detalle: "onclick escrito en el botón de Trabajar acá",
    directiva: "script-src-attr",
    fuente: "código en la página",
    opciones: [ARCHIVO("El clic pasa a un archivo del sitio."), HUELLA("Se mantiene en el HTML, con 'unsafe-hashes'.")],
    recomendada: "archivo",
    sinEl: "El botón está, pero no abre nada. Es una página que casi nadie recorre.",
  },
  {
    id: "chat",
    nombre: "Chat del proveedor anterior",
    detalle: "script que quedó pegado y ya no responde",
    directiva: "script-src-elem",
    fuente: "widget.chat-anterior.example",
    opciones: [
      FUERA("El proveedor ya no existe. Autorizarlo dejaría la puerta abierta a quien registre ese dominio."),
      ORIGEN("Solo si alguien todavía lo usa."),
    ],
    recomendada: "fuera",
    sinEl: "Nada cambia para el visitante: ese chat ya no aparecía.",
  },
];

export const RECURSO = Object.fromEntries(RECURSOS.map((r) => [r.id, r])) as Record<IdRecurso, Recurso>;

/* ---------- configuración en la dirección: solo valores conocidos ---------- */

const MODOS: ModoCsp[] = ["no", "estricta", "abierta", "informe", "medida"];
const MARCOS: ModoMarco[] = ["no", "meta", "encabezado"];
const E404: Modo404[] = ["azure", "portada", "propia"];

export const HOY: Config = { csp: "no", marco: "no", permisos: false, e404: "azure", decisiones: {} };

export function aConsulta(c: Config) {
  const d = RECURSOS.filter((r) => c.decisiones[r.id] && c.decisiones[r.id] !== "pendiente")
    .map((r) => `${r.id}.${c.decisiones[r.id]}`)
    .join("~");
  return `c=${c.csp}&m=${c.marco}&p=${c.permisos ? 1 : 0}&e=${c.e404}${d ? `&d=${d}` : ""}`;
}

export function deConsulta(q: URLSearchParams): Config {
  const uno = <T extends string>(v: string | null, lista: T[], base: T) => (lista.includes(v as T) ? (v as T) : base);
  const decisiones: Partial<Record<IdRecurso, Decision>> = {};
  for (const par of (q.get("d") ?? "").slice(0, 400).split("~")) {
    const [id, dec] = par.split(".");
    const r = RECURSOS.find((x) => x.id === id);
    if (r && r.opciones.some((o) => o.id === dec)) decisiones[r.id] = dec as Decision;
  }
  return {
    csp: uno(q.get("c"), MODOS, "no"),
    marco: uno(q.get("m"), MARCOS, "no"),
    permisos: q.get("p") === "1",
    e404: uno(q.get("e"), E404, "azure"),
    decisiones,
  };
}

export const direccion = (d: Destino, c: Config) => `/sitio/${d === "inexistente" ? "pagina-que-no-existe" : d}?${aConsulta(c)}`;

/* ---------- la política ---------- */

export function directivas(c: Config, conMuestra = false): [string, string[]][] {
  const es = (id: IdRecurso, d: Decision) => c.decisiones[id] === d;
  const script = ["'self'"];
  const estilo = ["'self'"];
  const img = ["'self'"];
  const letra = ["'self'"];
  const marcos: string[] = [];
  if (es("contador", "origen")) script.push("https://cdn.jsdelivr.net/npm/countup.js@2.8.0/");
  if (es("chat", "origen")) script.push("https://widget.chat-anterior.example");
  if (es("medicion", "huella")) script.push(HUELLAS.medicion!);
  if (es("formulario", "huella") || es("puestos", "huella")) script.push("'unsafe-hashes'");
  if (es("formulario", "huella")) script.push(HUELLAS.formulario!);
  if (es("puestos", "huella")) script.push(HUELLAS.puestos!);
  if (es("tipografia", "origen")) estilo.push("https://fonts.googleapis.com");
  if (es("estilo", "huella")) estilo.push("'unsafe-hashes'", HUELLAS.estilo!);
  if (es("letras", "origen")) letra.push("https://fonts.gstatic.com");
  if (es("fotos", "origen")) img.push("https://images.unsplash.com");
  if (es("mapa", "origen")) marcos.push("https://www.openstreetmap.org");
  if (conMuestra) {
    script.push("'report-sample'");
    estilo.push("'report-sample'");
  }
  const lista: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", script],
    ["style-src", estilo],
    ["img-src", img],
    ["font-src", letra],
    ["frame-src", marcos.length ? marcos : ["'none'"]],
    ["connect-src", ["'self'"]],
    ["form-action", ["'self'"]],
    ["base-uri", ["'self'"]],
    ["object-src", ["'none'"]],
  ];
  return lista;
}

const texto = (l: [string, string[]][]) => l.map(([k, v]) => `${k} ${v.join(" ")}`).join("; ");
const MARCO_CSP: [string, string[]] = ["frame-ancestors", ["'self'"]];

/** Los encabezados que Azure Static Web Apps agrega solo, sin configurar nada. */
export const DE_FABRICA: Record<string, string> = {
  "strict-transport-security": "max-age=10886400; includeSubDomains; preload",
  "referrer-policy": "same-origin",
  "x-content-type-options": "nosniff",
  "x-xss-protection": "1; mode=block",
  "x-dns-prefetch-control": "off",
};

export const PERMISOS = "camera=(), microphone=(), geolocation=(), payment=(), usb=()";

/** Lo que se agrega en globalHeaders para una configuración. */
export function agregados(c: Config): Record<string, string> {
  const h: Record<string, string> = {};
  const marco = c.marco === "encabezado";
  if (c.csp === "estricta") h["Content-Security-Policy"] = "default-src 'self'; object-src 'none'" + (marco ? "; frame-ancestors 'self'" : "");
  if (c.csp === "abierta") h["Content-Security-Policy"] = "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:" + (marco ? "; frame-ancestors 'self'" : "");
  if (c.csp === "medida") h["Content-Security-Policy"] = texto(marco ? [...directivas(c), MARCO_CSP] : directivas(c));
  if (c.csp === "informe") {
    h["Content-Security-Policy-Report-Only"] = texto(directivas(c, true));
  }
  if ((c.csp === "informe" || c.csp === "no") && marco) h["Content-Security-Policy"] = texto([MARCO_CSP]);
  if (marco) h["X-Frame-Options"] = "SAMEORIGIN";
  if (c.permisos) h["Permissions-Policy"] = PERMISOS;
  return h;
}

export function archivoAzure(c: Config): string {
  const j: Record<string, unknown> = {};
  const h = agregados(c);
  if (Object.keys(h).length) j.globalHeaders = h;
  if (c.e404 === "propia") j.responseOverrides = { "404": { rewrite: "/404.html" } };
  if (c.e404 === "portada") j.navigationFallback = { rewrite: "/index.html" };
  return JSON.stringify(j, null, 2);
}

/* ---------- qué recurso es cada aviso del navegador ---------- */

export function recursoDe(directiva = "", bloqueado = "", pagina: Destino = "inicio"): IdRecurso | null {
  if (/fonts\.googleapis/.test(bloqueado)) return "tipografia";
  if (/fonts\.gstatic/.test(bloqueado)) return "letras";
  if (/images\.unsplash/.test(bloqueado)) return "fotos";
  if (/jsdelivr/.test(bloqueado)) return "contador";
  if (/openstreetmap/.test(bloqueado)) return "mapa";
  if (/chat-anterior/.test(bloqueado)) return "chat";
  if (bloqueado === "inline") {
    if (directiva === "style-src-attr") return "estilo";
    if (directiva === "script-src-attr") return pagina === "trabajar" ? "puestos" : "formulario";
    if (directiva === "script-src-elem") return "medicion";
  }
  return null;
}

export const MODO_TXT: Record<ModoCsp, { nombre: string; corto: string; que: string }> = {
  no: { nombre: "Sin CSP", corto: "Sin CSP", que: "Como está el sitio hoy. Todo funciona y cualquier script que entre también." },
  estricta: { nombre: "Estricta genérica", corto: "Estricta", que: "default-src 'self', copiada sin mirar el sitio. El informe la aprueba y la página se rompe." },
  abierta: { nombre: "Abierta genérica", corto: "Abierta", que: "Asterisco y unsafe-inline. El informe ve una CSP, pero no frena a nadie." },
  informe: { nombre: "Solo informe", corto: "Informe", que: "No bloquea nada. El navegador avisa qué se rompería, para decidir antes." },
  medida: { nombre: "A medida, obligatoria", corto: "A medida", que: "Deja pasar solo lo que ustedes autorizaron y frena el resto." },
};
