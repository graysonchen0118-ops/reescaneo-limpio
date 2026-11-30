import { AZURE, RAIZ, WWW } from "../muestra";
import { IP_REENVIO } from "../reglas";
import type { Dominios, Registro } from "../tipos";

export const REGISTROS: Registro[] = [
  { id: "r1", tipo: "A", nombre: "@", valor: IP_REENVIO, ttl: 3600, nota: "Reenvío del registrador hacia www" },
  { id: "r2", tipo: "CNAME", nombre: "www", valor: AZURE, ttl: 3600, nota: "Sitio en Azure" },
  { id: "r3", tipo: "MX", nombre: "@", valor: `10 correo.${RAIZ}`, ttl: 3600, nota: "Correo, no se toca" },
  { id: "r4", tipo: "A", nombre: "correo", valor: "198.51.100.80", ttl: 3600, nota: "Servidor de correo" },
  { id: "r5", tipo: "TXT", nombre: "@", valor: "v=spf1 mx -all", ttl: 3600, nota: "Quién puede enviar correo" },
  { id: "r6", tipo: "TXT", nombre: "_dmarc", valor: "v=DMARC1; p=quarantine", ttl: 3600, nota: "Política de correo" },
  { id: "r7", tipo: "TXT", nombre: "_dnsauth.www", valor: "validacion-azure-7f31c0", ttl: 600, nota: "Validación de www en Azure" },
  { id: "r8", tipo: "CNAME", nombre: "seguimiento", valor: "app.proveedor-gps.example", ttl: 3600, nota: "Seguimiento de camiones" },
  { id: "r9", tipo: "CNAME", nombre: "autodiscover", valor: `correo.${RAIZ}`, ttl: 3600, nota: "Configuración de correo" },
  { id: "r10", tipo: "TXT", nombre: "@", valor: "verificacion-buscador=a81f0c", ttl: 3600, nota: "Verificación del buscador" },
];

export const DOMINIOS: Dominios = { agregados: [WWW], predeterminado: null };
