import Icone from "./Icone";
import "./Paginacao.css";

// Números das páginas com "..." quando há buracos. Ex.: 1 ... 4 5 6 ... 53
function numerosDePagina(atual, total) {
  const base = [1, total, atual - 1, atual, atual + 1]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const unicos = [...new Set(base)];

  const itens = [];
  unicos.forEach((numero, i) => {
    if (i > 0 && numero - unicos[i - 1] > 1) itens.push({ buraco: true, chave: `b${numero}` });
    itens.push({ numero, chave: `p${numero}` });
  });
  return itens;
}

export default function Paginacao({ total, pagina, porPagina, rotulo, onMudar }) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const inicio = total === 0 ? 0 : (pagina - 1) * porPagina + 1;
  const fim = Math.min(pagina * porPagina, total);

  return (
    <div className="paginacao">
      <span className="paginacao-resumo">
        Mostrando {inicio}–{fim} de {total} {rotulo}
      </span>

      <nav className="paginacao-botoes" aria-label="Páginas">
        <button
          className="pagina-botao"
          disabled={pagina <= 1}
          onClick={() => onMudar(pagina - 1)}
          aria-label="Página anterior"
        >
          <Icone nome="chevronLeft" tamanho={16} />
        </button>

        {numerosDePagina(pagina, totalPaginas).map((item) =>
          item.buraco ? (
            <span key={item.chave} className="pagina-buraco">
              …
            </span>
          ) : (
            <button
              key={item.chave}
              className={item.numero === pagina ? "pagina-botao ativa" : "pagina-botao"}
              onClick={() => onMudar(item.numero)}
              aria-current={item.numero === pagina ? "page" : undefined}
            >
              {item.numero}
            </button>
          ),
        )}

        <button
          className="pagina-botao"
          disabled={pagina >= totalPaginas}
          onClick={() => onMudar(pagina + 1)}
          aria-label="Próxima página"
        >
          <Icone nome="chevronRight" tamanho={16} />
        </button>
      </nav>
    </div>
  );
}
