import { useEffect } from "react";
import { moeda } from "../../../shared/lib/formatar";

// Janela que aparece ANTES de enviar. Fases: confirmar → enviando → ok / erro.
export default function ConfirmarEnvio({ envio, status, onConfirmar, onFechar }) {
  const enviando = envio.fase === "enviando";
  const modoTeste = status?.modo_teste;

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
            <h2 id="titulo-envio">Enviar cobrança por e-mail?</h2>
            <dl className="modal-dados">
              <dt>Cliente</dt>
              <dd>
                {envio.codigo} · {envio.nome}
              </dd>
              <dt>E-mail do cliente</dt>
              <dd>{envio.email}</dd>
              <dt>Títulos</dt>
              <dd>
                {envio.qtd} · total {moeda(envio.total)}
              </dd>
            </dl>
            {modoTeste && (
              <p className="aviso-teste">
                <b>Modo teste:</b> o e-mail vai para <b>{status.destino_teste}</b>, não para o cliente.
              </p>
            )}
            <div className="modal-botoes">
              <button className="botao" onClick={onFechar} disabled={enviando}>
                Cancelar
              </button>
              <button className="botao botao-primario" onClick={onConfirmar} disabled={enviando}>
                {enviando ? "Enviando..." : "Enviar"}
              </button>
            </div>
          </>
        )}

        {envio.fase === "ok" && (
          <>
            <h2 id="titulo-envio">E-mail enviado ✓</h2>
            <p>
              {envio.resultado.modo_teste
                ? `Teste enviado para ${envio.resultado.destino}. No envio de verdade, iria para ${envio.resultado.email_do_cliente}.`
                : `Cobrança enviada para ${envio.resultado.destino}.`}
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
