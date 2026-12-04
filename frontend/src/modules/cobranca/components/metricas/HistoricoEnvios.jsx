import { useEffect, useState } from "react";
import Icone from "../../../../shared/components/Icone";
import Paginacao from "../../../../shared/components/Paginacao";
import { moeda } from "../../../../shared/lib/formatar";
import { buscarEnvios } from "../../api";
import { BolinhaEntrega } from "../StatusEntrega";

const POR_PAGINA = 20;
const FILTROS_VAZIOS = { data_inicio: "", data_fim: "", status: "", modo: "" };

// "2026-12-03T16:54:22" -> "03/12/2026 16:54"
const dataHora = (iso) => {
  const [dia, hora] = iso.split("T");
  return `${dia.split("-").reverse().join("/")} ${hora.slice(0, 5)}`;
};

// "5599981234567" -> "(99) 98123-4567"; e-mail fica como está.
const destino = (e) =>
  e.canal === "whatsapp" && /^\d{13}$/.test(e.destino ?? "")
    ? `(${e.destino.slice(2, 4)}) ${e.destino.slice(4, 9)}-${e.destino.slice(9)}`
    : e.destino;

// Card "Histórico de envios": tabela com filtros, busca e paginação.
export default function HistoricoEnvios({ clienteId }) {
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  const [texto, setTexto] = useState(""); // o que está digitado na busca
  const [busca, setBusca] = useState(""); // a busca aplicada (300 ms depois de parar de digitar)
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState({ itens: [], total: 0 });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  // Aplica a busca só quando a pessoa para de digitar.
  useEffect(() => {
    const espera = setTimeout(() => {
      setBusca(texto.trim());
      setPagina(1);
    }, 300);
    return () => clearTimeout(espera);
  }, [texto]);

  // Busca a página sempre que um filtro ou a página muda.
  useEffect(() => {
    let ativo = true;
    buscarEnvios({ ...filtros, busca, cliente_id: clienteId, pagina, por_pagina: POR_PAGINA })
      .then((r) => {
        if (!ativo) return;
        setResultado(r);
        setErro(null);
      })
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [filtros, busca, clienteId, pagina]);

  function mudarFiltro(campo, valor) {
    setFiltros((atual) => ({ ...atual, [campo]: valor }));
    setPagina(1);
  }

  function limparFiltros() {
    setFiltros(FILTROS_VAZIOS);
    setTexto("");
    setPagina(1);
  }

  const temFiltro = texto || Object.values(filtros).some(Boolean);

  return (
    <section className="cartao config-card">
      <header>
        <h2>Histórico de envios</h2>
        <p className="config-descricao">Todos os e-mails de cobrança, do mais recente para o mais antigo.</p>
      </header>

      <div className="filtros-historico">
        <label>
          <span>De</span>
          <input type="date" value={filtros.data_inicio} onChange={(e) => mudarFiltro("data_inicio", e.target.value)} />
        </label>
        <label>
          <span>Até</span>
          <input type="date" value={filtros.data_fim} onChange={(e) => mudarFiltro("data_fim", e.target.value)} />
        </label>
        <label>
          <span>Situação</span>
          <select value={filtros.status} onChange={(e) => mudarFiltro("status", e.target.value)}>
            <option value="">Todas</option>
            <option value="enviado">Enviado</option>
            <option value="erro">Erro</option>
          </select>
        </label>
        <label>
          <span>Tipo</span>
          <select value={filtros.modo} onChange={(e) => mudarFiltro("modo", e.target.value)}>
            <option value="">Reais e testes</option>
            <option value="real">Só reais</option>
            <option value="teste">Só testes</option>
          </select>
        </label>
        <label className="filtro-busca">
          <span>Buscar</span>
          <input
            type="search"
            placeholder="Nome ou código do cliente, ou código do título"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </label>
        {temFiltro && (
          <button type="button" className="botao-pill" onClick={limparFiltros}>
            Limpar filtros
          </button>
        )}
      </div>

      {erro && <p className="modal-erro">{erro}</p>}

      {!carregando && resultado.itens.length === 0 ? (
        <p className="estado-vazio">
          {temFiltro ? "Nenhum envio encontrado com esses filtros." : "Nenhum e-mail enviado ainda."}
        </p>
      ) : (
        <>
          <div className="tabela-rolagem">
            <table className="detalhe-tabela historico-tabela">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Cliente</th>
                  <th>Enviado para</th>
                  <th className="num">Títulos</th>
                  <th className="num">Total</th>
                  <th>Situação</th>
                  <th>Entrega</th>
                  <th>Tipo</th>
                  <th>Enviado por</th>
                </tr>
              </thead>
              <tbody>
                {resultado.itens.map((e) => (
                  <tr key={e.id}>
                    <td>{dataHora(e.data_hora)}</td>
                    <td>
                      <span className="cod">{e.codigo_cliente}</span> · {e.cliente}
                    </td>
                    <td>
                      <span className="destino-canal" title={e.canal === "whatsapp" ? "WhatsApp" : "E-mail"}>
                        <Icone nome={e.canal === "whatsapp" ? "whatsapp" : "mail"} tamanho={14} />
                        {destino(e)}
                      </span>
                    </td>
                    <td className="num">{e.qtd_titulos}</td>
                    <td className="num">{moeda(e.total ?? 0)}</td>
                    <td>
                      <span
                        className={e.status === "enviado" ? "chip-status ok" : "chip-status erro"}
                        title={e.erro || ""}
                      >
                        {e.status === "enviado" ? "Enviado" : "Erro"}
                      </span>
                    </td>
                    <td>
                      {e.status === "enviado" ? (
                        <BolinhaEntrega
                          entrega={e.entrega ?? "pendente"}
                          detalhe={e.entrega_detalhe}
                        />
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {e.modo_teste ? (
                        <span className="chip-status teste">Teste</span>
                      ) : (
                        <span className="chip-status real">Real</span>
                      )}
                    </td>
                    <td>{e.usuario_nome ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginacao
            total={resultado.total}
            pagina={pagina}
            porPagina={POR_PAGINA}
            rotulo="envios"
            onMudar={setPagina}
          />
        </>
      )}
    </section>
  );
}
