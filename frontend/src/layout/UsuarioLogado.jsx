import Icone from "../shared/components/Icone";

// Canto superior direito: quem está usando o sistema e o botão de sair.
export default function UsuarioLogado({ usuario, onSair }) {
  return (
    <div className="usuario-logado">
      <span className="usuario-nome" title={usuario.email}>
        <Icone nome="usuario" tamanho={16} />
        {usuario.nome}
      </span>
      <button type="button" className="botao-sair" onClick={onSair} title="Sair do sistema">
        <Icone nome="sair" tamanho={16} />
        Sair
      </button>
    </div>
  );
}
