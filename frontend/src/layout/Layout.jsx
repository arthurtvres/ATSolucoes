import BotaoTema from "./BotaoTema";
import Sidebar from "./Sidebar";
import "./layout.css";

// A moldura do ERP: menu à esquerda e o módulo ao lado.
export default function Layout({
  modulos,
  atual,
  onSelecionar,
  tema,
  onAlternarTema,
  recolhido,
  onAlternarRecolhido,
  children,
}) {
  return (
    <div className={recolhido ? "shell recolhido" : "shell"}>
      <Sidebar
        modulos={modulos}
        atual={atual}
        onSelecionar={onSelecionar}
        recolhido={recolhido}
        onAlternarRecolhido={onAlternarRecolhido}
      />
      <BotaoTema tema={tema} onAlternar={onAlternarTema} />
      <main className="pagina">{children}</main>
    </div>
  );
}
