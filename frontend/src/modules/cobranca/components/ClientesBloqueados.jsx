import { useEffect, useMemo, useState } from "react";
import Icone from "../../../shared/components/Icone";
import { bloquearCliente, desbloquearCliente, listarBloqueados } from "../api";
import BuscaCliente from "./BuscaCliente";

const dataBr = (iso) => iso.slice(0, 10).split("-").reverse().join("/");

// Card 02: clientes isentos da cobrança (ex.: empresas do próprio grupo).
// Eles somem da lista de títulos e dos totais, e o envio é recusado.
export default function ClientesBloqueados({ onMudou }) {
  const [lista, setLista] = useState([]);
  const [escolhido, setEscolhido] = useState(null); // cliente escolhido na busca
  const [chaveBusca, setChaveBusca] = useState(0); // trocar a chave limpa o campo de busca
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  // Carrega a lista ao abrir.
  useEffect(() => {
    let ativo = true;
    listarBloqueados()
      .then((dados) => ativo && setLista(dados))
      .catch((e) => ativo && setErro(e.message));
    return () => {
      ativo = false;
    };
  }, []);

  // Faz a ação, recarrega a lista daqui e avisa a página para atualizar os títulos.
  async function executar(acao) {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      setLista(await listarBloqueados());
      onMudou();
      return true;
    } catch (e) {
      setErro(e.message);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  async function bloquear(evento) {
    evento.preventDefault();
    if (!escolhido) return;
    const deuCerto = await executar(() => bloquearCliente(escolhido.codigo, motivo));
    if (deuCerto) {
      setEscolhido(null);
      setChaveBusca((n) => n + 1);
      setMotivo("");
    }
  }

  function remover(cliente) {
    if (window.confirm(`Voltar a cobrar ${cliente.codigo} · ${cliente.nome}?`)) {
      executar(() => desbloquearCliente(cliente.cliente_id));
    }
  }

  const idsBloqueados = useMemo(() => new Set(lista.map((c) => c.cliente_id)), [lista]);

  return (
    <section className="cartao config-card">
      <header>
        <h2>02. Clientes isentos da cobrança</h2>
        <p className="config-descricao">
          Clientes adicionados aqui não aparecerão na lista e não receberão e-mails de cobrança.
        </p>
      </header>

      <form className="config-corpo" onSubmit={bloquear}>
        <div className="campo">
          <label htmlFor="codigo-isento">Código do cliente</label>
          {/* o nome aparece sozinho ao lado do código */}
          <div className="campo-codigo-nome">
            <BuscaCliente
              key={chaveBusca}
              id="codigo-isento"
              onEscolher={setEscolhido}
              jaUsados={idsBloqueados}
            />
            <span className={escolhido ? "nome-escolhido" : "nome-escolhido sem-nome"}>
              {escolhido ? escolhido.nome : "Nome do cliente"}
            </span>
          </div>
        </div>

        <div className="campo">
          <label htmlFor="motivo-isencao">Motivo da isenção (opcional)</label>
          <input
            id="motivo-isencao"
            type="text"
            placeholder="Ex.: Empresa do próprio grupo"
            value={motivo}
            maxLength={200}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>

        {erro && <p className="modal-erro">{erro}</p>}

        <div className="config-rodape">
          <button className="botao-pill" disabled={!escolhido || ocupado}>
            Adicionar cliente
          </button>
        </div>
      </form>

      <div className="config-separador" />
      <h3 className="config-subtitulo">Clientes cadastrados</h3>

      {lista.length === 0 ? (
        <div className="estado-vazio">
          <Icone nome="users" tamanho={22} />
          <p>Nenhum cliente isento da cobrança.</p>
        </div>
      ) : (
        <table className="detalhe-tabela tabela-bloqueados">
          <thead>
            <tr>
              <th>Cód.</th>
              <th>Cliente</th>
              <th>Motivo</th>
              <th>Desde</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.cliente_id}>
                <td className="cod">{c.codigo}</td>
                <td>{c.nome}</td>
                <td>{c.motivo || "—"}</td>
                <td>{dataBr(c.data_hora)}</td>
                <td className="num">
                  <button className="botao" onClick={() => remover(c)} disabled={ocupado}>
                    Remover
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
