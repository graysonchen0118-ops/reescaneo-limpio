import { HOY } from "../muestra";
import type { Evento, Subida, Tarea } from "../tipos";

export const BLOQUES = ["Antes de subir", "Con el equipo en la llamada", "Después del reescaneo"];

export const TAREAS: Tarea[] = [
  { id: "t1", bloque: BLOQUES[0], texto: "Guardar la respuesta actual de cada dirección", responsable: "mariana", hecha: true },
  { id: "t2", bloque: BLOQUES[0], texto: "Recorrer las seis páginas en modo informe y usar cada formulario y botón", responsable: "tomas", hecha: false },
  { id: "t3", bloque: BLOQUES[0], texto: "Decidir cada recurso que avisó el navegador", responsable: "tomas", hecha: false },
  { id: "t4", bloque: BLOQUES[0], texto: "Publicar 404.html en la raíz del sitio", responsable: "tomas", hecha: false },
  { id: "t5", bloque: BLOQUES[0], texto: "Confirmar en qué carpeta toma Azure el archivo de configuración", responsable: "mariana", hecha: false },
  { id: "t6", bloque: BLOQUES[1], texto: "Subir la versión y compartir pantalla", responsable: "mariana", hecha: false },
  { id: "t7", bloque: BLOQUES[1], texto: "Leer los encabezados de cada dirección en vivo", responsable: "mariana", hecha: false },
  { id: "t8", bloque: BLOQUES[1], texto: "Enviar una consulta real desde el formulario", responsable: "carla", hecha: false },
  { id: "t9", bloque: BLOQUES[1], texto: "Agregar el dominio sin www y marcar el predeterminado", responsable: "julian", hecha: false },
  { id: "t10", bloque: BLOQUES[2], texto: "Pedir el reescaneo", responsable: "carla", hecha: false },
  { id: "t11", bloque: BLOQUES[2], texto: "Adjuntar el antes y el después de cada hallazgo", responsable: "carla", hecha: false },
  { id: "t12", bloque: BLOQUES[2], texto: "Guardar la versión aprobada para poder volver a ella", responsable: "mariana", hecha: false },
];

export const SUBIDAS: Subida[] = [
  { id: "v3", version: 3, config: HOY, autor: "tomas", cuando: "Lunes, 16:20", nota: "Correcciones de código del informe" },
  { id: "v2", version: 2, config: HOY, autor: "tomas", cuando: "Lunes, 12:02", nota: "Imágenes por https" },
  { id: "v1", version: 1, config: HOY, autor: "mariana", cuando: "Viernes, 18:47", nota: "Versión que leyó el informe" },
];

export const EVENTOS: Evento[] = [
  { id: "s1", texto: "El equipo cerró 14 hallazgos de código", cuando: "Lunes, 16:25" },
  { id: "s2", texto: "Se cargó el informe con 41 hallazgos", cuando: "Viernes, 18:50" },
];
