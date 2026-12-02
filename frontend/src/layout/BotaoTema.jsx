import Icone from "../shared/components/Icone";

// Botão redondo no canto da tela para trocar entre tema escuro e claro.
export default function BotaoTema({ tema, onAlternar }) {
  const escuro = tema === "dark";
  const texto = escuro ? "Usar tema claro" : "Usar tema escuro";

  return (
    <button className="botao-tema" onClick={onAlternar} title={texto} aria-label={texto}>
      <Icone nome={escuro ? "sol" : "lua"} tamanho={18} />
    </button>
  );
}
