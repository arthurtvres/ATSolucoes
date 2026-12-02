import { useCallback, useEffect, useMemo, useState } from "react";
import Abas from "../../shared/components/Abas";
import Icone from "../../shared/components/Icone";
import Paginacao from "../../shared/components/Paginacao";
import {
  LIMITE_TITULOS,
  buscarEmpresas,
  buscarTitulos,
  gravarDiasParaCobrar,
  lerDiasParaCobrar,
} from "./api";
import ConfiguracaoCobranca from "./components/ConfiguracaoCobranca";
import AgruparPor from "./components/AgruparPor";
import FiltroContato from "./components/FiltroContato";
import SelectEmpresa from "./components/SelectEmpresa";
import Resumo from "./components/Resumo";
import TabelaClientes from "./components/TabelaClientes";
import TabelaDatas from "./components/TabelaDatas";
import TabelaTitulos from "./components/TabelaTitulos";
import { CAMPOS_ORDENACAO, ORDEM_INICIAL, agrupar, ordenar, proximaOrdem } from "./regras";
import "./cobranca.css";

const POR_PAGINA = 10;
const ROTULOS = { cliente: "clientes", data: "datas", nenhum: "títulos" };
const ABAS = [
  { id: "titulos", rotulo: "Títulos" },
  { id: "configuracao", rotulo: "Configuração" },
];

const buscarTudo = () => Promise.all([lerDiasParaCobrar(), buscarTitulos(), buscarEmpresas()]);

export default function CobrancaPage() {
  const [aba, setAba] = useState("titulos");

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

  const aplicar = useCallback(([config, lista, listaEmpresas]) => {
    setDias(config.dias);
    setTitulos(lista);
    setEmpresas(listaEmpresas);
    setErro(null);
  }, []);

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
    setAba(id);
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

  return (
    <>
      <header className="titulo-pagina">
        <h1>
          Cobrança <span className="traco">–</span> títulos em atraso
        </h1>
        <p>Clientes com título vencido e não pago.</p>
      </header>

      <Abas abas={ABAS} atual={aba} onMudar={mudarAba} />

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

      {aba === "titulos" && (
        <>
          {titulos.length >= LIMITE_TITULOS && (
            <div className="cartao aviso-erro">
              A lista foi cortada em {LIMITE_TITULOS} títulos. Os totais estão incompletos.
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
    </>
  );
}
