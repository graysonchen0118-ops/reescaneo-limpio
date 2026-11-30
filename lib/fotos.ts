export const FOTOS = {
  patagonia: "photo-1548776729-e820047ca445",
  salinas: "photo-1763110803995-0ed3438ebfc3",
  puente: "photo-1532665469716-ef45431df414",
  monumento: "photo-1663851753121-abd417bfb0b3",
  blanco: "photo-1695222833131-54ee679ae8e5",
  deposito: "photo-1689942010216-dc412bb1e7a9",
  chalten: "photo-1557481457-d8e8ca4cd404",
} as const;

export const foto = (id: string, w: number, h: number) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&q=78`;
export const cara = (id: string, t = 96) => `https://images.unsplash.com/${id}?w=${t}&h=${t}&fit=crop&crop=faces&q=80`;
