import { useEffect, useState } from "react";
import Icone from "../../../shared/components/Icone";
import { moeda } from "../../../shared/lib/formatar";
import { previaWhatsapp } from "../api";

const NOME_CANAL = { email: "e-mail", whatsapp: "WhatsApp" };

// "5599981234567" -> "(99) 98123-4567"
const telefone = (n) => (n ? `(${n.slice(2, 4)}) ${n.slice(4, 9)}-${n.slice(9)}` : "");

// Um dos dois botões grandes de escolher o canal.
function OpcaoCanal({ canal, icone, titulo, contato, travadoAte, escolhido, onEscolher }) {
  const motivo = !contato ? "Sem cadastro" : travadoAte ? `Liberado em ${travadoAte}` : null;
  return (
    <button
      type="button"
      className={escolhido ? "opcao-canal escolhida" : "opcao-canal"}
      disabled={Boolean(motivo)}
      onClick={() => onEscolher(canal)}
      aria-pressed={escolhido}
    >
      <Icone nome={icone} tamanho={20} />
      <span className="opcao-titulo">{titulo}</span>
      <span className="opcao-contato">{motivo ?? contato}</span>
    </button>
  );
}

// Janela que aparece ANTES de enviar. Fases: confirmar → enviando → ok / erro.
export default function ConfirmarEnvio({ envio, status, empresaId, onConfirmar, onEscolherCanal, onFechar }) {
  const enviando = envio.fase === "enviando";
  const zap = envio.canal === "whatsapp";
  const modoTeste = zap ? status?.whatsapp?.modo_teste : status?.modo_teste;
  const destinoTeste = zap ? telefone(status?.whatsapp?.destino_teste) : status?.destino_teste;

  // Texto do WhatsApp como o cliente vai ver (busca uma vez por cliente).
  const [previa, setPrevia] = useState({ clienteId: null, texto: null, erro: null });
  useEffect(() => {
    if (!zap) return;
    let ativo = true;
    previaWhatsapp(envio.clienteId, empresaId)
      .then((p) => ativo && setPrevia({ clienteId: envio.clienteId, texto: p.texto, erro: null }))
      .catch((e) => ativo && setPrevia({ clienteId: envio.clienteId, texto: null, erro: e.message }));
    return () => {
      ativo = false;
    };
  }, [zap, envio.clienteId, empresaId]);
  const previaAtual = previa.clienteId === envio.clienteId ? previa : null;

  // Esc fecha a janela (menos durante o envio).
  useEffect(() => {
    const aoTeclar = (evento) => {
      if (evento.key === "Escape" && !enviando) onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [enviando, onFechar]);

  return (
    <div className="modal-fundo" onMouseDown={() => !enviando && onFechar()}>
      <div
        className="cartao modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-envio"
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        {(envio.fase === "confirmar" || enviando) && (
          <>
            <h2 id="titulo-envio">Enviar cobrança</h2>
            <dl className="modal-dados">
              <dt>Cliente</dt>
              <dd>
                {envio.codigo} · {envio.nome}
              </dd>
              <dt>Títulos</dt>
              <dd>
                {envio.qtd} · total {moeda(envio.total)}
              </dd>
            </dl>

            <div className="escolha-canal" role="group" aria-label="Enviar por">
              <span className="escolha-rotulo">Enviar por:</span>
              <OpcaoCanal
                canal="email"
                icone="mail"
                titulo="E-mail"
                contato={envio.email}
                travadoAte={envio.liberado?.email}
                escolhido={!zap}
                onEscolher={onEscolherCanal}
              />
              <OpcaoCanal
                canal="whatsapp"
                icone="whatsapp"
                titulo="WhatsApp"
                contato={telefone(envio.whatsapp)}
                travadoAte={envio.liberado?.whatsapp}
                escolhido={zap}
                onEscolher={onEscolherCanal}
              />
            </div>

            {zap && (
              <div className="previa-zap">
                <span className="previa-rotulo">O cliente vai receber:</span>
                {previaAtual?.texto && <p className="previa-balao">{previaAtual.texto}</p>}
                {previaAtual?.erro && <p className="modal-erro">{previaAtual.erro}</p>}
                {!previaAtual && <p className="previa-carregando">Carregando...</p>}
              </div>
            )}

            {modoTeste && (
              <p className="aviso-teste">
                <b>Modo teste:</b> o {NOME_CANAL[envio.canal]} vai para <b>{destinoTeste}</b>, não para o
                cliente.
              </p>
            )}
            <div className="modal-botoes">
              <button className="botao" onClick={onFechar} disabled={enviando}>
                Cancelar
              </button>
              <button
                className="botao botao-primario"
                onClick={onConfirmar}
                disabled={enviando || Boolean(zap && previaAtual?.erro)}
              >
                {enviando ? "Enviando..." : `Enviar ${NOME_CANAL[envio.canal]}`}
              </button>
            </div>
          </>
        )}

        {envio.fase === "ok" && (
          <>
            <h2 id="titulo-envio">{zap ? "WhatsApp enviado ✓" : "E-mail enviado ✓"}</h2>
            <p>
              {envio.resultado.modo_teste
                ? `Teste enviado para ${zap ? telefone(envio.resultado.destino) : envio.resultado.destino}. ` +
                  `No envio de verdade, iria para ${zap ? telefone(envio.resultado.numero_do_cliente) : envio.resultado.email_do_cliente}.`
                : `Cobrança enviada para ${zap ? telefone(envio.resultado.destino) : envio.resultado.destino}.`}
            </p>
            <div className="modal-botoes">
              <button className="botao botao-primario" onClick={onFechar}>
                Fechar
              </button>
            </div>
          </>
        )}

        {envio.fase === "erro" && (
          <>
            <h2 id="titulo-envio">Não foi possível enviar</h2>
            <p className="modal-erro">{envio.mensagem}</p>
            <div className="modal-botoes">
              <button className="botao" onClick={onFechar}>
                Fechar
              </button>
              <button className="botao botao-primario" onClick={onConfirmar}>
                Tentar de novo
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
