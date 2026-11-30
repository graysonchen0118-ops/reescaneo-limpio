export type ModoCsp = "no" | "estricta" | "abierta" | "informe" | "medida";
export type ModoMarco = "no" | "meta" | "encabezado";
export type Modo404 = "azure" | "portada" | "propia";

export type IdPagina = "inicio" | "servicios" | "flota" | "sucursales" | "contacto" | "trabajar";
export type Destino = IdPagina | "inexistente";

export type IdRecurso = "tipografia" | "letras" | "fotos" | "contador" | "medicion" | "estilo" | "mapa" | "formulario" | "puestos" | "chat";
/** Lo que hay que usar, no solo abrir, para que el navegador avise. */
export type Accionable = "formulario" | "puestos";
export type Decision = "pendiente" | "origen" | "huella" | "archivo" | "fuera";

export interface Config {
  csp: ModoCsp;
  marco: ModoMarco;
  permisos: boolean;
  e404: Modo404;
  decisiones: Partial<Record<IdRecurso, Decision>>;
}

export interface Recurso {
  id: IdRecurso;
  nombre: string;
  detalle: string;
  directiva: string;
  fuente: string;
  opciones: { id: Decision; texto: string; motivo: string }[];
  recomendada: Decision;
  sinEl: string;
}

export interface Respuesta {
  destino: Destino;
  ruta: string;
  estado: number;
  encabezados: Record<string, string>;
  propia404: boolean;
}

export type Regla = "marco" | "csp" | "permisos" | "nosniff" | "referrer" | "p404" | "http" | "dominio" | "codigo";
export type Severidad = "alta" | "media" | "baja";
export type EstadoHallazgo = "abierto" | "listo" | "cerrado" | "aceptado";
export type Capa = "Azure" | "Dominio" | "Código";

export interface Nota {
  id: string;
  autor: string;
  texto: string;
  cuando: string;
}

export interface Hallazgo {
  id: string;
  titulo: string;
  regla: Regla;
  capa: Capa;
  severidad: Severidad;
  /** página o dirección donde lo marcó el informe */
  destino: string;
  pagina?: Destino;
  estado: EstadoHallazgo;
  responsable: string;
  informe: string;
  antes: string;
  despues: string | null;
  notas: Nota[];
}

export interface Persona {
  id: string;
  nombre: string;
  rol: string;
  foto: string;
}

export type TipoDns = "A" | "ALIAS" | "CNAME" | "MX" | "TXT";

export interface Registro {
  id: string;
  tipo: TipoDns;
  nombre: string;
  valor: string;
  ttl: number;
  nota: string;
}

export interface Salto {
  url: string;
  codigo: number | null;
  nota: string;
}

export interface Cadena {
  origen: string;
  nombre: string;
  esquema: "http" | "https";
  saltos: Salto[];
  resultado: "bien" | "copia" | "lento" | "error";
  motivo: string;
}

export interface Dominios {
  agregados: string[];
  predeterminado: string | null;
}

export interface Tarea {
  id: string;
  bloque: string;
  texto: string;
  responsable: string;
  hecha: boolean;
}

export interface Subida {
  id: string;
  version: number;
  config: Config;
  autor: string;
  cuando: string;
  nota: string;
}

export interface Veredicto {
  n: number;
  cuando: string;
  version: number;
  cerrados: string[];
  abiertos: string[];
  perdidos: IdRecurso[];
  formulario: boolean;
  frenado: boolean;
}

export interface Consulta {
  id: string;
  nombre: string;
  texto: string;
  modo: ModoCsp;
  cuando: string;
}

export interface Evento {
  id: string;
  texto: string;
  cuando: string;
}

export interface Toast {
  id: number;
  tono: "ok" | "alerta" | "info";
  texto: string;
}

/** Lo que el sitio de muestra le cuenta al panel desde dentro del marco. */
export interface Aviso {
  muestra: true;
  tipo: "cargada" | "violacion" | "intento" | "consulta" | "visita" | "intruso" | "uso";
  pagina: Destino;
  directiva?: string;
  bloqueado?: string;
  disposicion?: "report" | "enforce";
  codigo?: string;
  prueba?: boolean;
  /** visto en la lista de archivos cargados, no por un aviso de la política */
  inventario?: boolean;
  corrio?: boolean;
  accion?: Accionable;
  anduvo?: boolean;
  nombre?: string;
  texto?: string;
}
