import BotaoTema from "./BotaoTema";
import Sidebar from "./Sidebar";
import UsuarioLogado from "./UsuarioLogado";
import "./layout.css";

// A moldura do ERP: menu à esquerda e o módulo ao lado.
export default function Layout({
  modulos,
  atual,
  secao,
  onNavegar,
  tema,
  onAlternarTema,
  recolhido,
  onAlternarRecolhido,
  usuario,
  onSair,
  children,
}) {
  return (
    <div className={recolhido ? "shell recolhido" : "shell"}>
      <Sidebar
        modulos={modulos}
        atual={atual}
        secao={secao}
        onNavegar={onNavegar}
        recolhido={recolhido}
        onAlternarRecolhido={onAlternarRecolhido}
      />
      <div className="topo-acoes">
        <UsuarioLogado usuario={usuario} onSair={onSair} />
        <BotaoTema tema={tema} onAlternar={onAlternarTema} />
      </div>
      <main className="pagina">{children}</main>
    </div>
  );
}
