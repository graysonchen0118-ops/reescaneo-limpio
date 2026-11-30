import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";
import { Proveedor } from "@/lib/store";
import Cabecera from "@/components/Cabecera";
import Pie from "@/components/Pie";
import { Toasts } from "@/components/ui";
import { Fondo } from "@/components/three";

const lexend = Lexend({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Reescaneo Limpio",
  description: "Los hallazgos de un sitio en Azure Static Web Apps, cerrados con encabezados reales y sin que el visitante note nada distinto.",
};

export const viewport: Viewport = { themeColor: "#062a33" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // cada visita recibe su propio nonce, así que la página se arma en el momento
  await connection();
  return (
    <html lang="es">
      <body className={lexend.className}>
        <Proveedor>
          <Fondo />
          <Cabecera />
          <main className="contenido main">{children}</main>
          <Pie />
          <Toasts />
        </Proveedor>
      </body>
    </html>
  );
}
