import "./Abas.css";

// Abas simples. Cada aba tem { id, rotulo }.
export default function Abas({ abas, atual, onMudar }) {
  return (
    <div className="abas" role="tablist">
      {abas.map((aba) => (
        <button
          key={aba.id}
          role="tab"
          aria-selected={aba.id === atual}
          className={aba.id === atual ? "aba ativa" : "aba"}
          onClick={() => onMudar(aba.id)}
        >
          {aba.rotulo}
        </button>
      ))}
    </div>
  );
}
