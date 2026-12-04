import { useCallback, useEffect, useMemo, useState } from "react";
import Abas from "../../shared/components/Abas";
import { SECOES_COBRANCA } from "./secoes";
import Icone from "../../shared/components/Icone";
import Paginacao from "../../shared/components/Paginacao";
import {
  LIMITE_TITULOS,
  buscarEmpresas,
  buscarTitulos,
  enviarEmailCliente,
  enviarWhatsappCliente,
  gravarDiasParaCobrar,
  lerDiasParaCobrar,
  lerStatusMensagens,
  lerUltimosEnvios,
  atualizarEntregas,
} from "./api";
import { LegendaEntrega } from "./components/StatusEntrega";
import ClientesBloqueados from "./components/ClientesBloqueados";
import IntervaloCobrancas from "./components/IntervaloCobrancas";
import MetricasCobranca from "./components/metricas/MetricasCobranca";
import ConfiguracaoCobranca from "./components/ConfiguracaoCobranca";
import ConfirmarEnvio from "./components/ConfirmarEnvio";
import AgruparPor from "./components/AgruparPor";
import FiltroContato from "./components/FiltroContato";
import SelectEmpresa from "./components/SelectEmpresa";
import Resumo from "./components/Resumo";
import TabelaClientes from "./components/TabelaClientes";
import TabelaDatas from "./components/TabelaDatas";
import TabelaTitulos from "./components/TabelaTitulos";
import {
  CAMPOS_ORDENACAO,
  ORDEM_INICIAL,
  agrupar,
  ordenar,
  proximaOrdem,
  situacaoCobranca,
} from "./regras";
import "./cobranca.css";

const POR_PAGINA = 10;
const ROTULOS = { cliente: "clientes", data: "datas", nenhum: "títulos" };

const buscarTudo = () =>
  Promise.all([
    lerDiasParaCobrar(),
    buscarTitulos(),
    buscarEmpresas(),
    lerStatusMensagens(),
    lerUltimosEnvios(),
  ]);

// A seção (aba) é escolhida de fora: pelo menu lateral ou pelas abas desta tela.
export default function CobrancaPage({ secao: aba = "titulos", onMudarSecao }) {

  const [titulos, setTitulos] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [empresaId, setEmpresaId] = useState(null); // null = todas as empresas
  const [dias, setDias] = useState(3);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState(null);

  const [modo, setModo] = useState("cliente");
  const [busca, setBusca] = useState("");
  const [soComContato, setSoComContato] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [ordens, setOrdens] = useState(ORDEM_INICIAL); // uma ordem para cada visão

  const [statusEnvio, setStatusEnvio] = useState(null); // modo teste, destino...
  const [envio, setEnvio] = useState(null); // janela de confirmação aberta (ou null)
  const [ultimosEnvios, setUltimosEnvios] = useState({}); // {email: {cliente_id: ...}, whatsapp: {...}}

  // "Cobrado há 3 dias" (pela cobrança mais recente, de qualquer canal), se chegou (bolinha)
  // e até quando cada canal fica travado.
  const situacaoDe = (clienteId) => {
    const intervalo = statusEnvio?.dias_entre_cobrancas ?? 0;
    const porEmail = ultimosEnvios.email?.[clienteId];
    const porZap = ultimosEnvios.whatsapp?.[clienteId];
    const ultimo = [porEmail && { ...porEmail, canal: "email" }, porZap && { ...porZap, canal: "whatsapp" }]
      .filter(Boolean)
      .sort((a, b) => (a.data_hora < b.data_hora ? 1 : -1))[0];
    return {
      texto: situacaoCobranca(ultimo?.data_hora, intervalo).texto,
      canal: ultimo?.canal ?? null,
      entrega: ultimo?.entrega ?? null,
      detalheEntrega: ultimo?.detalhe ?? null,
      liberado: {
        email: situacaoCobranca(porEmail?.data_hora, intervalo).liberadoEm,
        whatsapp: situacaoCobranca(porZap?.data_hora, intervalo).liberadoEm,
      },
    };
  };

  // Ao abrir: pergunta ao Brevo se os e-mails pendentes chegaram e atualiza as bolinhas.
  useEffect(() => {
    let ativo = true;
    atualizarEntregas()
      .then(() => lerUltimosEnvios())
      .then((ultimos) => ativo && setUltimosEnvios(ultimos))
      .catch(() => {}); // se falhar, as bolinhas ficam como estavam
    return () => {
      ativo = false;
    };
  }, []);

  const aplicar = useCallback(([config, lista, listaEmpresas, status, ultimos]) => {
    setUltimosEnvios(ultimos);
    setDias(config.dias);
    setTitulos(lista);
    setEmpresas(listaEmpresas);
    setStatusEnvio(status);
    setErro(null);
  }, []);

  // ---------- envio da cobrança ----------
  // Abre a confirmação com os dados do cliente (só os títulos da empresa escolhida).
  function abrirEnvio(clienteId) {
    const doCliente = filtrados.filter((t) => t.cliente_id === clienteId);
    if (doCliente.length === 0) return;
    const { liberado } = situacaoDe(clienteId);
    const { email, whatsapp } = doCliente[0];
    setEnvio({
      fase: "confirmar",
      clienteId,
      nome: doCliente[0].cliente,
      codigo: doCliente[0].codigo_cliente,
      email,
      whatsapp,
      liberado,
      // já vem escolhido o primeiro canal que dá para usar
      canal: email && !liberado.email ? "email" : "whatsapp",
      qtd: doCliente.length,
      total: doCliente.reduce((soma, t) => soma + t.valor, 0),
    });
  }

  async function confirmarEnvio() {
    setEnvio((atual) => ({ ...atual, fase: "enviando" }));
    try {
      const enviar = envio.canal === "whatsapp" ? enviarWhatsappCliente : enviarEmailCliente;
      const resultado = await enviar(envio.clienteId, empresaId);
      setEnvio((atual) => ({ ...atual, fase: "ok", resultado }));
      // a lista já passa a mostrar "Cobrado hoje" (se falhar, não estraga o envio que deu certo)
      lerUltimosEnvios()
        .then(setUltimosEnvios)
        .catch(() => {});
    } catch (e) {
      setEnvio((atual) => ({ ...atual, fase: "erro", mensagem: e.message }));
    }
  }

  const fecharEnvio = useCallback(() => setEnvio(null), []);
  const escolherCanal = (canal) => setEnvio((atual) => ({ ...atual, canal }));

  // Carrega ao abrir a tela.
  useEffect(() => {
    let ativo = true;
    buscarTudo()
      .then((resultado) => ativo && aplicar(resultado))
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [aplicar]);

  // Roda uma ação (gravar e/ou buscar) e depois atualiza a lista na tela.
  async function executar(acao) {
    setOcupado(true);
    setSalvo(false);
    try {
      await acao();
      aplicar(await buscarTudo());
      return true;
    } catch (e) {
      setErro(e.message);
      return false;
    } finally {
      setOcupado(false);
      setCarregando(false);
    }
  }

  const recarregar = () => executar(async () => {});

  async function salvarConfiguracao(novosDias) {
    const deuCerto = await executar(() => gravarDiasParaCobrar(novosDias));
    setSalvo(deuCerto);
    setPagina(1);
  }

  function mudarAba(id) {
    onMudarSecao?.(id);
    setSalvo(false);
  }

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return titulos.filter((t) => {
      if (empresaId && t.empresa_id !== empresaId) return false;
      if (termo &&!t.cliente.toLowerCase().includes(termo) && String(t.codigo_cliente) !== termo) {
        return false;
      }
      if (soComContato && !t.email && !t.whatsapp) return false;
      return true;
    });
  }, [titulos, empresaId, busca, soComContato]);

  const grupos = useMemo(() => agrupar(filtrados, modo), [filtrados, modo]);

  // O que a tabela mostra: grupos (cliente/data) ou títulos soltos, na ordem escolhida.
  const ordem = ordens[modo];
  const itens = useMemo(
    () => ordenar(grupos ?? filtrados, CAMPOS_ORDENACAO[modo][ordem.campo], ordem.direcao),
    [grupos, filtrados, modo, ordem],
  );

  // Clicar no título de uma coluna: ordena por ela; clicar de novo, inverte.
  function ordenarPor(campo) {
    setOrdens((atuais) => ({ ...atuais, [modo]: proximaOrdem(atuais[modo], campo) }));
    setPagina(1);
  }
  const totalPaginas = Math.max(1, Math.ceil(itens.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const daPagina = itens.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA);

  // Ao mudar um filtro, volta para a primeira página.
  const mudar = (definir) => (valor) => {
    definir(valor);
    setPagina(1);
  };

  const abaAtual = SECOES_COBRANCA.find((a) => a.id === aba);

  return (
    <>
      <header className="titulo-pagina">
        <h1>
          Cobrança <span className="traco">–</span> {abaAtual.titulo}
        </h1>
        <p>{abaAtual.descricao}</p>
      </header>

      <Abas abas={SECOES_COBRANCA} atual={aba} onMudar={mudarAba} />

      {erro && (
        <div className="cartao aviso-erro">
          <strong>Não foi possível carregar.</strong> {erro}
          <button className="botao" onClick={recarregar} disabled={ocupado}>
            Tentar de novo
          </button>
        </div>
      )}

      {aba === "configuracao" && (
        <ConfiguracaoCobranca
          key={dias}
          dias={dias}
          salvando={ocupado}
          salvo={salvo}
          onSalvar={salvarConfiguracao}
        />
      )}
      {aba === "configuracao" && <ClientesBloqueados onMudou={recarregar} />}
      {aba === "configuracao" && <IntervaloCobrancas onMudou={recarregar} />}
      {aba === "metricas" && <MetricasCobranca />}

      {aba === "titulos" && (
        <>
          {titulos.length >= LIMITE_TITULOS && (
            <div className="cartao aviso-erro">
              A lista foi cortada em {LIMITE_TITULOS} títulos. Os totais estão incompletos.
            </div>
          )}

          {(statusEnvio?.modo_teste || statusEnvio?.whatsapp?.modo_teste) && (
            <div className="cartao aviso-teste">
              <b>Modo teste ligado:</b>{" "}
              {statusEnvio.modo_teste && (
                <>
                  os e-mails vão para <b>{statusEnvio.destino_teste}</b>
                  {statusEnvio.whatsapp?.modo_teste ? " e " : ""}
                </>
              )}
              {statusEnvio.whatsapp?.modo_teste && (
                <>
                  os WhatsApps vão para <b>{statusEnvio.whatsapp.destino_teste || "(número de teste não configurado)"}</b>
                </>
              )}
              , não para os clientes.
            </div>
          )}
          {statusEnvio && !statusEnvio.chave_configurada && (
            <div className="cartao aviso-erro">
              A chave do Brevo não está configurada: o envio de e-mail não vai funcionar.
            </div>
          )}

          <Resumo titulos={filtrados} />

          {/* Filtros: um bloco separado, em cima da lista */}
          <section className="cartao filtros-barra" aria-label="Filtros">
            <div className="filtros-esquerda">
              <SelectEmpresa empresas={empresas} valor={empresaId} onMudar={mudar(setEmpresaId)} />
              <AgruparPor modo={modo} onModo={mudar(setModo)} />
            </div>
            <div className="painel-ferramentas">
              <label className="busca">
                <Icone nome="search" tamanho={16} />
                <input
                  type="search"
                  placeholder="Buscar cliente ou código..."
                  value={busca}
                  onChange={(e) => mudar(setBusca)(e.target.value)}
                />
              </label>
              <FiltroContato ativo={soComContato} onMudar={mudar(setSoComContato)} />
            </div>
          </section>

          {/* Lista: o bloco "Títulos em atraso", embaixo dos filtros */}
          <section className="cartao painel">
            <div className="painel-topo">
              <h2>
                <Icone nome="lista" tamanho={20} />
                Títulos em atraso
              </h2>
              <LegendaEntrega />
            </div>

            {carregando ? (
              <p className="vazio">Carregando...</p>
            ) : itens.length === 0 ? (
              <p className="vazio">Nenhum título encontrado com esses filtros.</p>
            ) : (
              <>
                {modo === "cliente" && (
                  <TabelaClientes
                    grupos={daPagina}
                    empresaId={empresaId}
                    ordem={ordem}
                    onOrdenar={ordenarPor}
                    onEnviar={abrirEnvio}
                    situacaoDe={situacaoDe}
                  />
                )}
                {modo === "data" && (
                  <TabelaDatas grupos={daPagina} ordem={ordem} onOrdenar={ordenarPor} />
                )}
                {modo === "nenhum" && (
                  <TabelaTitulos
                    titulos={daPagina}
                    empresaId={empresaId}
                    ordem={ordem}
                    onOrdenar={ordenarPor}
                    onEnviar={abrirEnvio}
                    situacaoDe={situacaoDe}
                  />
                )}
                <Paginacao
                  total={itens.length}
                  pagina={paginaAtual}
                  porPagina={POR_PAGINA}
                  rotulo={ROTULOS[modo]}
                  onMudar={setPagina}
                />
              </>
            )}
          </section>
        </>
      )}

      {envio && (
        <ConfirmarEnvio
          envio={envio}
          status={statusEnvio}
          empresaId={empresaId}
          onConfirmar={confirmarEnvio}
          onEscolherCanal={escolherCanal}
          onFechar={fecharEnvio}
        />
      )}
    </>
  );
}
