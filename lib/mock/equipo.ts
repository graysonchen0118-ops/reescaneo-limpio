import type { Persona } from "../tipos";

export const EQUIPO: Persona[] = [
  { id: "mariana", nombre: "Mariana Olguín", rol: "Infraestructura, acceso a Azure", foto: "photo-1573497019940-1c28c88b4f3e" },
  { id: "tomas", nombre: "Tomás Iriarte", rol: "Desarrollo del sitio", foto: "photo-1542211295-d5bf730e56cd" },
  { id: "carla", nombre: "Carla Benedetti", rol: "Auditoría, pide el informe", foto: "photo-1590650213165-c1fef80648c4" },
  { id: "julian", nombre: "Julián Sosa", rol: "DNS y soporte", foto: "photo-1790597037823-dff303880283" },
];

export const persona = (id: string) => EQUIPO.find((p) => p.id === id) ?? EQUIPO[0];
