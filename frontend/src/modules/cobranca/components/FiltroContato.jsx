import Icone from "../../../shared/components/Icone";

// Liga/desliga "só quem tem e-mail ou WhatsApp".
export default function FiltroContato({ ativo, onMudar }) {
  return (
    <button
      className={ativo ? "chip-filtro ativo" : "chip-filtro"}
      role="switch"
      aria-checked={ativo}
      onClick={() => onMudar(!ativo)}
    >
      <Icone nome="filter" tamanho={15} />
      Só com contato
    </button>
  );
}
