import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "./api";
import Conversa from "./components/Conversa";
import ListaConversas from "./components/ListaConversas";
import "./mensagens.css";

const ATUALIZAR_A_CADA = 5000; // ms: busca mensagens novas sozinho

// Tela de conversas do WhatsApp pelo número de cobrança.
export default function MensagensPage() {
  const [conversas, setConversas] = useState(null); // null = carregando
  const [selecionada, setSelecionada] = useState(null); // telefone
  const [aberta, setAberta] = useState(null); // conversa completa, com mensagens
  const [abertaNoCelular, setAbertaNoCelular] = useState(false); // tela pequena: lista OU conversa
  const [erroLista, setErroLista] = useState(null);
  const [erroConversa, setErroConversa] = useState(null);
  const atual = useRef(null); // telefone aberto agora: ignora respostas atrasadas de outra conversa

  const carregarLista = useCallback(
    () =>
      api
        .listarConversas()
        .then((lista) => {
          setConversas(lista);
          setErroLista(null);
        })
        .catch((e) => setErroLista(e.message)),
    [],
  );

  const carregarConversa = useCallback(
    (tel) =>
      api
        .abrirConversa(tel)
        .then((c) => {
          if (atual.current !== tel) return;
          setAberta(c);
          if (c.mensagens.some((m) => m.direcao === "entrada")) api.marcarLida(tel).catch(() => {});
        })
        .catch((e) => setErroConversa(e.message)),
    [],
  );

  // Lista: carrega e atualiza sozinha.
  useEffect(() => {
    let ativo = true;
    const buscar = () => ativo && carregarLista();
    buscar();
    const timer = setInterval(buscar, ATUALIZAR_A_CADA);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [carregarLista]);

  // Conversa aberta: carrega e atualiza sozinha.
  useEffect(() => {
    if (!selecionada) return undefined;
    let ativo = true;
    const buscar = () => ativo && carregarConversa(selecionada);
    buscar();
    const timer = setInterval(buscar, ATUALIZAR_A_CADA);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [selecionada, carregarConversa]);

  function selecionar(tel) {
    if (tel !== selecionada) {
      setAberta(null);
      setErroConversa(null);
    }
    atual.current = tel;
    setSelecionada(tel);
    setAbertaNoCelular(true);
    // abriu = leu (some o contador na hora)
    setConversas((atuais) => atuais?.map((c) => (c.telefone === tel ? { ...c, nao_lidas: 0 } : c)));
  }

  // Envia e recarrega. Devolve true se deu certo (para limpar o campo).
  async function executar(acao) {
    setErroConversa(null);
    try {
      await acao();
      await Promise.all([carregarConversa(selecionada), carregarLista()]);
      return true;
    } catch (e) {
      setErroConversa(e.message);
      return false;
    }
  }

  const mostrar = aberta && aberta.telefone === selecionada ? aberta : null;

  return (
    <>
      <header className="titulo-pagina">
        <h1>
          Mensagens <span className="traco">–</span> WhatsApp
        </h1>
        <p>Conversas com os clientes pelo número de cobrança.</p>
      </header>

      {erroLista && <p className="modal-erro">Não foi possível carregar as conversas: {erroLista}</p>}

      <div className={abertaNoCelular ? "cartao mensagens-painel mostrando-conversa" : "cartao mensagens-painel"}>
        {conversas === null ? (
          <div className="conversa-nenhuma">Carregando conversas...</div>
        ) : (
          <ListaConversas conversas={conversas} selecionada={selecionada} onSelecionar={selecionar} />
        )}
        {mostrar ? (
          <Conversa
            conversa={mostrar}
            erro={erroConversa}
            onEnviar={(texto) => executar(() => api.responder(selecionada, texto))}
            onEnviarArquivo={(arquivo, legenda) => executar(() => api.enviarArquivo(selecionada, arquivo, legenda))}
            onEnviarCobranca={() => executar(() => api.enviarCobranca(selecionada))}
            onVoltar={() => setAbertaNoCelular(false)}
          />
        ) : (
          <div className="conversa-nenhuma">
            {selecionada ? erroConversa || "Carregando..." : "Escolha uma conversa ao lado."}
          </div>
        )}
      </div>
    </>
  );
}
