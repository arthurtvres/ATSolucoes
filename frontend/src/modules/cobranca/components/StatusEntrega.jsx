// Situação da cobrança de cada cliente, com cor E nome (a cor nunca é a única informação).
const SITUACOES = {
  enviado: { rotulo: "Enviado", classe: "verde", dica: "O e-mail chegou ao cliente." },
  pendente: {
    rotulo: "Pendente",
    classe: "laranja",
    dica: "O e-mail saiu, mas a entrega ainda não foi confirmada.",
  },
  naoEnviado: { rotulo: "Não enviado", classe: "cinza", dica: "Este cliente ainda não foi cobrado." },
  falhou: {
    rotulo: "Não entregue",
    classe: "vermelho",
    dica: "O e-mail voltou. Confira o endereço de e-mail no cadastro do cliente.",
  },
};

const ORDEM_LEGENDA = ["enviado", "pendente", "naoEnviado", "falhou"];

// entrega vem do backend: null (nunca cobrado), 'pendente', 'entregue', 'aberto' ou 'falhou'.
function chaveDa(entrega) {
  if (!entrega) return "naoEnviado";
  if (entrega === "entregue" || entrega === "aberto") return "enviado";
  if (entrega === "falhou") return "falhou";
  return "pendente";
}

// Bolinha colorida + texto. Sem texto próprio, mostra o nome da situação.
export function BolinhaEntrega({ entrega, detalhe, children }) {
  const situacao = SITUACOES[chaveDa(entrega)];
  const dica = detalhe ? `${situacao.rotulo}: ${detalhe}` : `${situacao.rotulo}: ${situacao.dica}`;
  return (
    <span className={`status-entrega ${situacao.classe}`} title={dica}>
      <span className="bolinha" aria-hidden="true" />
      {children ?? situacao.rotulo}
    </span>
  );
}

// Legenda das cores, para ninguém precisar adivinhar.
export function LegendaEntrega() {
  return (
    <ul className="legenda-entrega" aria-label="O que cada cor quer dizer">
      {ORDEM_LEGENDA.map((chave) => (
        <li key={chave} title={SITUACOES[chave].dica}>
          <span className={`status-entrega ${SITUACOES[chave].classe}`}>
            <span className="bolinha" aria-hidden="true" />
            {SITUACOES[chave].rotulo}
          </span>
        </li>
      ))}
    </ul>
  );
}
