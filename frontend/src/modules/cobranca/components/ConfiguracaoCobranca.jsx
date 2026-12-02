import { useState } from "react";
import { dataLimite } from "../regras";

const OPCOES = [1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60, 90, 120, 180, 365];

// Aba "Configuração": quantos dias de atraso até um título entrar na cobrança.
export default function ConfiguracaoCobranca({ dias, salvando, salvo, onSalvar }) {
  const [valor, setValor] = useState(dias);

  const opcoes = OPCOES.includes(dias) ? OPCOES : [...OPCOES, dias].sort((a, b) => a - b);

  function enviar(evento) {
    evento.preventDefault();
    onSalvar(valor);
  }

  return (
    <section className="cartao configuracao">
      <h2>Quando começar a cobrar</h2>
      <p className="ajuda">
        Só aparecem na lista os títulos com pelo menos esta quantidade de dias de atraso.
      </p>

      <form className="config-form" onSubmit={enviar}>
        <label htmlFor="dias">Cobrar a partir de</label>
        <select id="dias" value={valor} onChange={(e) => setValor(Number(e.target.value))}>
          {opcoes.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <span>dias de atraso</span>
        <button className="botao botao-primario" disabled={salvando || valor === dias}>
          {salvando ? "Salvando..." : "Salvar"}
        </button>
      </form>

      <p className="ajuda">
        Hoje isso quer dizer: títulos vencidos até <strong>{dataLimite(valor)}</strong>.
      </p>

      {salvo && <p className="sucesso">Configuração salva. A lista de títulos foi atualizada.</p>}
    </section>
  );
}
