import { useEffect, useState } from "react";
import { gravarDiasEntreCobrancas, lerDiasEntreCobrancas } from "../api";

const OPCOES = [0, 1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60, 90];
const rotulo = (d) => (d === 0 ? "sem trava" : `${d} ${d === 1 ? "dia" : "dias"}`);

// Card 03: depois de cobrar um cliente, quantos dias esperar para cobrar de novo.
export default function IntervaloCobrancas({ onMudou }) {
  const [salvo, setSalvo] = useState(null); // valor que está gravado
  const [valor, setValor] = useState(7); // valor escolhido na tela
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    let ativo = true;
    lerDiasEntreCobrancas()
      .then(({ dias }) => {
        if (!ativo) return;
        setSalvo(dias);
        setValor(dias);
      })
      .catch((e) => ativo && setErro(e.message));
    return () => {
      ativo = false;
    };
  }, []);

  async function salvar(evento) {
    evento.preventDefault();
    setSalvando(true);
    setErro(null);
    setMensagem(null);
    try {
      const { dias } = await gravarDiasEntreCobrancas(valor);
      setSalvo(dias);
      setMensagem("Alterações salvas.");
      onMudou();
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  const opcoes = OPCOES.includes(valor) ? OPCOES : [...OPCOES, valor].sort((a, b) => a - b);

  return (
    <section className="cartao config-card">
      <header>
        <h2>03. Intervalo entre cobranças</h2>
        <p className="config-descricao">
          Evita que o mesmo cliente receba cobrança repetida em poucos dias.
        </p>
      </header>

      <form className="config-corpo" onSubmit={salvar}>
        <div className="config-linha">
          <label htmlFor="intervalo">Não cobrar o mesmo cliente antes de</label>
          <select
            id="intervalo"
            className="select-destaque"
            value={valor}
            onChange={(e) => setValor(Number(e.target.value))}
          >
            {opcoes.map((d) => (
              <option key={d} value={d}>
                {rotulo(d)}
              </option>
            ))}
          </select>
        </div>

        <div className="config-separador" />

        <p className="config-resultado">
          {valor === 0 ? (
            "Sem trava: o mesmo cliente pode ser cobrado várias vezes no mesmo dia."
          ) : (
            <>
              Depois de uma cobrança, o próximo e-mail para o mesmo cliente só sai depois de{" "}
              <strong className="data-destaque">{rotulo(valor)}</strong>.
            </>
          )}
        </p>

        {mensagem && <p className="sucesso">{mensagem}</p>}
        {erro && <p className="modal-erro">{erro}</p>}

        <div className="config-rodape">
          <button className="botao-pill" disabled={salvando || salvo === null || valor === salvo}>
            {salvando ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </section>
  );
}
