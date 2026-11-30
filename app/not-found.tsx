import Link from "next/link";

export default function NoEsta() {
  return (
    <div className="hoja">
      <div className="tarjeta no-esta">
        <h1>Esa página no está</h1>
        <p>La dirección no corresponde a ninguno de los cinco pasos. Esta respuesta también lleva su 404 y todos los encabezados.</p>
        <Link href="/" className="btn btn-pri">
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
