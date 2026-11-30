import { AZURE, PAGINAS, RAIZ, rutaDe } from "../muestra";
import type { Destino, Hallazgo } from "../tipos";

const lista: Omit<Hallazgo, "id">[] = [];
const destinos: Destino[] = [...PAGINAS.map((p) => p.id), "inexistente"];

const base = { estado: "abierto" as const, despues: null, notas: [] };

for (const p of destinos) {
  lista.push({
    ...base,
    titulo: "La página se puede mostrar dentro de otro sitio",
    regla: "marco",
    capa: "Azure",
    severidad: "media",
    destino: rutaDe(p),
    pagina: p,
    responsable: "mariana",
    informe: "Clickjacking: no hay X-Frame-Options ni frame-ancestors en la respuesta.",
    antes: "Sin X-Frame-Options ni frame-ancestors",
  });
}
for (const p of destinos) {
  lista.push({
    ...base,
    titulo: "Falta la política de contenido (CSP)",
    regla: "csp",
    capa: "Azure",
    severidad: "media",
    destino: rutaDe(p),
    pagina: p,
    responsable: "tomas",
    informe: "La respuesta no incluye el encabezado Content-Security-Policy.",
    antes: "Sin Content-Security-Policy",
  });
}
for (const p of destinos) {
  lista.push({
    ...base,
    titulo: "Falta Permissions-Policy",
    regla: "permisos",
    capa: "Azure",
    severidad: "baja",
    destino: rutaDe(p),
    pagina: p,
    responsable: "mariana",
    informe: "La respuesta no limita cámara, micrófono, ubicación ni pagos.",
    antes: "Sin Permissions-Policy",
  });
}
lista.push(
  {
    ...base,
    titulo: "La dirección sin www pasa por http antes de llegar a https",
    regla: "http",
    capa: "Dominio",
    severidad: "alta",
    destino: `http://${RAIZ}`,
    responsable: "julian",
    informe: "El primer salto de la redirección sigue siendo http.",
    antes: "302 hacia http://www, recién después https",
  },
  {
    ...base,
    titulo: "La dirección sin www no responde por https",
    regla: "dominio",
    capa: "Dominio",
    severidad: "media",
    destino: `https://${RAIZ}`,
    responsable: "julian",
    informe: "No se pudo establecer la conexión segura.",
    antes: "Sin respuesta en https",
  },
  {
    ...base,
    titulo: "El sitio completo también está en la dirección de Azure",
    regla: "dominio",
    capa: "Dominio",
    severidad: "baja",
    destino: `https://${AZURE}`,
    responsable: "mariana",
    informe: "El mismo contenido responde 200 en una segunda dirección.",
    antes: "200 en la dirección de Azure",
  },
  {
    ...base,
    titulo: "Página de error genérica del proveedor",
    regla: "p404",
    capa: "Azure",
    severidad: "baja",
    destino: rutaDe("inexistente"),
    pagina: "inexistente",
    responsable: "tomas",
    informe: "La página 404 identifica al proveedor y está en inglés.",
    antes: "404 con la página genérica de Azure",
  },
  {
    ...base,
    titulo: "La página 404 sale sin X-Content-Type-Options",
    regla: "nosniff",
    capa: "Azure",
    severidad: "baja",
    destino: rutaDe("inexistente"),
    pagina: "inexistente",
    responsable: "mariana",
    informe: "Falta X-Content-Type-Options solo en las rutas que no existen.",
    antes: "Sin X-Content-Type-Options",
  },
  {
    ...base,
    titulo: "La página 404 sale sin Referrer-Policy",
    regla: "referrer",
    capa: "Azure",
    severidad: "baja",
    destino: rutaDe("inexistente"),
    pagina: "inexistente",
    responsable: "mariana",
    informe: "Falta Referrer-Policy solo en las rutas que no existen.",
    antes: "Sin Referrer-Policy",
  },
);

const codigo: [string, Destino[], Hallazgo["severidad"], string, string, string][] = [
  ["Biblioteca jQuery con fallas conocidas", ["inicio", "flota"], "alta", "Versión con fallas publicadas.", "jquery-1.12.4.min.js", "Biblioteca quitada, no se usaba"],
  ["Contenido pedido por http dentro de una página https", ["flota", "sucursales"], "media", "Imágenes cargadas por http.", "src=\"http://...\"", "Todas las imágenes por https"],
  ["Enlaces externos sin rel noopener", ["inicio", "servicios", "sucursales"], "baja", "La página abierta puede controlar a la que la abrió.", "target=\"_blank\" sin rel", "rel=\"noopener noreferrer\""],
  ["Comentarios internos visibles en el HTML", ["inicio", "contacto", "trabajar"], "baja", "Nombres de servidores en comentarios.", "<!-- servidor viejo -->", "Comentarios quitados al publicar"],
  ["Correos en texto plano", ["sucursales", "contacto"], "baja", "Direcciones fáciles de recolectar.", "mailto: en el HTML", "Reemplazados por el formulario"],
  ["Copia de respaldo accesible", ["inicio"], "media", "Se puede descargar una copia vieja de la portada.", "/inicio.bak responde 200", "Archivo fuera de la carpeta publicada"],
  ["Campo sin etiqueta de autocompletado", ["contacto"], "baja", "El navegador guarda datos en equipos compartidos.", "autocomplete sin definir", "autocomplete=\"off\""],
];
for (const [titulo, donde, severidad, informe, antes, despues] of codigo) {
  for (const p of donde) {
    lista.push({ titulo, regla: "codigo", capa: "Código", severidad, destino: rutaDe(p), pagina: p, estado: "cerrado", responsable: "tomas", informe, antes, despues, notas: [] });
  }
}

export const HALLAZGOS: Hallazgo[] = lista.map((h, i) => ({ ...h, id: `H-${String(i + 1).padStart(2, "0")}` }));

const anota = (i: number, autor: string, texto: string, cuando: string) => {
  HALLAZGOS[i].notas = [...HALLAZGOS[i].notas, { id: `s${i}-${HALLAZGOS[i].notas.length}`, autor, texto, cuando }];
};
anota(0, "carla", "Es el que más preguntaron en la reunión de auditoría.", "Lunes, 10:12");
anota(11, "tomas", "Cuidado acá: el formulario usa código escrito en la etiqueta.", "Lunes, 11:40");
anota(13, "mariana", "En esta ruta no aparece ni lo que Azure agrega solo en las demás.", "Martes, 09:05");
anota(21, "julian", "El registrador hace el reenvío, por eso el salto no pasa por Azure.", "Martes, 09:31");
