import { Revela } from "./ui";

export default function Encabezado({ n, titulo, texto, children }: { n: number; titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className={`cab-pagina entra ${n === 3 ? "decide" : ""}`}>
      <div className="cab-num">{n}</div>
      <div className="cab-txt">
        <h1>{titulo}</h1>
        <p>{texto}</p>
      </div>
      {children ? <Revela className="cab-extra">{children}</Revela> : null}
    </div>
  );
}
