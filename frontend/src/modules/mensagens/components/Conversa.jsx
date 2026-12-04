import { Fragment, useEffect, useRef } from "react";
import Icone from "../../../shared/components/Icone";
import { moeda, plural } from "../../../shared/lib/formatar";
import { urlPdfCliente } from "../../cobranca/api";
import { dia, hora, telefone } from "../formato";
import Avatar from "./Avatar";
import CampoMensagem from "./CampoMensagem";
import Midia from "./Midia";
import Tiques from "./Tiques";

// Coluna da direita: dados do cliente, as mensagens e o campo para responder.
export default function Conversa({ conversa, erro, onEnviar, onEnviarArquivo, onEnviarCobranca, onVoltar }) {
  const fim = useRef(null);
  const total = conversa.mensagens.length;

  // Sempre mostra a mensagem mais recente (lá embaixo).
  useEffect(() => {
    fim.current?.scrollIntoView({ block: "end" });
  }, [conversa.telefone, total]);

  const { divida } = conversa;

  return (
    <section className="conversa">
      <header className="conversa-topo">
        <button type="button" className="conversa-voltar" onClick={onVoltar} aria-label="Voltar para a lista">
          <Icone nome="chevronLeft" tamanho={20} />
        </button>
        <Avatar nome={conversa.nome} tamanho={44} />
        <div className="conversa-cliente">
          <strong>{conversa.nome}</strong>
          <span>
            {conversa.codigo ? `Cód. ${conversa.codigo} · ` : "Não é cliente cadastrado · "}
            {telefone(conversa.telefone)}
          </span>
        </div>
        {divida && divida.qtd > 0 && (
          <div className="conversa-divida">
            <span className="divida-valor">{moeda(divida.total)}</span>
            <span className="divida-qtd">em atraso · {plural(divida.qtd, "título", "títulos")}</span>
          </div>
        )}
        {conversa.cliente_id && divida?.qtd > 0 && (
          <a
            className="botao botao-contorno conversa-titulos"
            href={urlPdfCliente(conversa.cliente_id)}
            target="_blank"
            rel="noreferrer"
          >
            <Icone nome="lista" tamanho={16} />
            Ver títulos
          </a>
        )}
      </header>

      <div className="conversa-mensagens">
        {conversa.mensagens.map((m, i) => {
          const d = dia(m.data_hora);
          const novoDia = i === 0 || dia(conversa.mensagens[i - 1].data_hora) !== d;
          const saida = m.direcao === "saida";
          return (
            <Fragment key={m.id}>
              {novoDia && (
                <div className="separador-dia">
                  <span>{d}</span>
                </div>
              )}
              <div className={saida ? "balao enviado" : "balao recebido"}>
                {m.tipo === "cobranca" && (
                  <span className="balao-etiqueta">
                    <Icone nome="cobranca" tamanho={13} />
                    Mensagem de cobrança
                  </span>
                )}
                {m.tipo !== "texto" && m.tipo !== "cobranca" && <Midia mensagem={m} />}
                {m.texto && <p>{m.texto}</p>}
                {m.status === "falhou" && (
                  <span className="balao-erro">Não entregue{m.erro ? `: ${m.erro}` : ""}</span>
                )}
                <span className="balao-rodape">
                  {saida && m.usuario_nome && <span className="balao-autor">{m.usuario_nome} ·</span>}
                  {hora(m.data_hora)}
                  {saida && <Tiques status={m.status} erro={m.erro} />}
                </span>
              </div>
            </Fragment>
          );
        })}
        <div ref={fim} />
      </div>

      {erro && <p className="conversa-erro">{erro}</p>}

      <CampoMensagem
        key={conversa.telefone}
        janelaAberta={conversa.janela_aberta}
        podeCobrar={Boolean(conversa.cliente_id)}
        onEnviar={onEnviar}
        onEnviarArquivo={onEnviarArquivo}
        onEnviarCobranca={onEnviarCobranca}
      />
    </section>
  );
}
