import { useState } from "react";
import { dataLimite } from "../regras";

const OPCOES = [1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60, 90, 120, 180, 365];
const rotuloDias = (d) => `${d} ${d === 1 ? "dia" : "dias"}`;

// Card 01: quantos dias de atraso até um título entrar na cobrança.
export default function ConfiguracaoCobranca({ dias, salvando, salvo, onSalvar }) {
  const [valor, setValor] = useState(dias);

  const opcoes = OPCOES.includes(dias) ? OPCOES : [...OPCOES, dias].sort((a, b) => a - b);

  function enviar(evento) {
    evento.preventDefault();
    onSalvar(valor);
  }

  return (
    <section className="cartao config-card">
      <header>
        <h2>01. Início da cobrança</h2>
        <p className="config-descricao">
          Defina quando os títulos vencidos passam a aparecer na lista de cobrança.
        </p>
      </header>

      <form className="config-corpo" onSubmit={enviar}>
        <div className="config-linha">
          <label htmlFor="dias">Cobrar a partir de</label>
          <select
            id="dias"
            className="select-destaque"
            value={valor}
            onChange={(e) => setValor(Number(e.target.value))}
          >
            {opcoes.map((d) => (
              <option key={d} value={d}>
                {rotuloDias(d)}
              </option>
            ))}
          </select>
          <span>de atraso</span>
        </div>

        <div className="config-separador" />

        <p className="config-resultado">
          Somente títulos vencidos até <strong className="data-destaque">{dataLimite(valor)}</strong>{" "}
          serão cobrados.
        </p>

        {salvo && <p className="sucesso">Alterações salvas. A lista de títulos foi atualizada.</p>}

        <div className="config-rodape">
          <button className="botao-pill" disabled={salvando || valor === dias}>
            {salvando ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </section>
  );
}
