import Icone from "../../../shared/components/Icone";

// Título de coluna que ordena a tabela ao clicar. A seta mostra a direção atual.
export default function ColunaOrdenavel({ campo, ordem, onOrdenar, className, children }) {
  const ativa = ordem.campo === campo;
  const crescente = ordem.direcao === "asc";
  const sort = ativa ? (crescente ? "ascending" : "descending") : "none";
  const icone = ativa ? (crescente ? "ordemAsc" : "ordemDesc") : "ordem";

  return (
    <th className={className} aria-sort={sort}>
      <button
        className={ativa ? "ordenar ativa" : "ordenar"}
        onClick={() => onOrdenar(campo)}
        title="Clique para ordenar"
      >
        {children}
        <Icone nome={icone} tamanho={14} />
      </button>
    </th>
  );
}
