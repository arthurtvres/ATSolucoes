import { useEffect, useRef, useState } from "react";
import Icone from "../../../shared/components/Icone";

// O que dá para anexar (o WhatsApp aceita mais, mas isso cobre boleto, comprovante e foto).
const ACEITOS = {
  "image/jpeg": 5,
  "image/png": 5,
  "application/pdf": 16,
}; // tipo -> tamanho máximo em MB

function problemaDoArquivo(arquivo) {
  const maximo = ACEITOS[arquivo.type];
  if (!maximo) return "Só dá para enviar foto (JPG ou PNG) ou PDF.";
  if (arquivo.size > maximo * 1024 * 1024) return `Arquivo muito grande. O máximo é ${maximo} MB.`;
  return null;
}

// Rodapé da conversa: escrever, anexar e enviar.
// Regra do WhatsApp: mensagem livre (texto ou arquivo) só até 24h depois da última mensagem
// do cliente. Depois disso, só dá para mandar a mensagem de cobrança aprovada.
// As funções on* devolvem uma promessa com true se deu certo (aí o campo é limpo).
export default function CampoMensagem({ janelaAberta, podeCobrar, onEnviar, onEnviarArquivo, onEnviarCobranca }) {
  const [texto, setTexto] = useState("");
  const [arquivo, setArquivo] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const seletor = useRef(null);

  // Miniatura da foto escolhida (o endereço temporário é liberado depois).
  const [miniatura, setMiniatura] = useState(null);
  useEffect(() => {
    if (!arquivo?.type.startsWith("image/")) return undefined;
    const url = URL.createObjectURL(arquivo);
    setMiniatura(url); // eslint-disable-line react-hooks/set-state-in-effect -- sincroniza com o arquivo escolhido
    return () => {
      URL.revokeObjectURL(url);
      setMiniatura(null);
    };
  }, [arquivo]);

  function escolher(novo) {
    if (!novo) return;
    const problema = problemaDoArquivo(novo);
    setAviso(problema);
    setArquivo(problema ? null : novo);
  }

  async function rodar(acao) {
    setEnviando(true);
    setAviso(null);
    try {
      return await acao();
    } catch (e) {
      setAviso(`Não deu para enviar: ${e.message}`); // nunca falhar calado
      return false;
    } finally {
      setEnviando(false);
    }
  }

  async function enviar(evento) {
    evento.preventDefault();
    const limpo = texto.trim();
    if (enviando || (!limpo && !arquivo)) return;
    const deu = await rodar(() => (arquivo ? onEnviarArquivo(arquivo, limpo) : onEnviar(limpo)));
    if (deu) {
      setTexto("");
      setArquivo(null);
    }
  }

  if (!janelaAberta) {
    return (
      <div className="campo-fechado">
        <p>
          <strong>Não dá para escrever livremente agora.</strong> O cliente não mandou mensagem nas
          últimas 24 horas. Pela regra do WhatsApp, só podemos enviar a mensagem de cobrança.
          Quando ele responder, você volta a poder escrever.
        </p>
        {podeCobrar && (
          <button
            type="button"
            className="botao botao-primario"
            disabled={enviando}
            onClick={() => rodar(onEnviarCobranca)}
          >
            <Icone nome="send" tamanho={16} />
            {enviando ? "Enviando..." : "Enviar mensagem de cobrança"}
          </button>
        )}
        {aviso && <span className="anexado-aviso">{aviso}</span>}
      </div>
    );
  }

  return (
    <div className="campo-rodape">
      {(arquivo || aviso) && (
        <div className="campo-anexado">
          {arquivo && (
            <>
              {miniatura ? (
                <img src={miniatura} alt="" className="anexado-miniatura" />
              ) : (
                <span className="arquivo-icone">PDF</span>
              )}
              <span className="anexado-nome">
                {arquivo.name}
                <small>Escreva uma legenda (opcional) e clique em enviar.</small>
              </span>
              <button
                type="button"
                className="anexado-tirar"
                onClick={() => setArquivo(null)}
                disabled={enviando}
                aria-label="Tirar arquivo"
                title="Tirar arquivo"
              >
                ×
              </button>
            </>
          )}
          {aviso && <span className="anexado-aviso">{aviso}</span>}
        </div>
      )}

      <form className="campo-mensagem" onSubmit={enviar}>
        <input
          ref={seletor}
          type="file"
          hidden
          accept={Object.keys(ACEITOS).join(",")}
          onChange={(e) => {
            escolher(e.target.files[0]);
            e.target.value = ""; // deixa escolher o mesmo arquivo de novo
          }}
        />
        <button
          type="button"
          className="campo-icone"
          title="Anexar foto ou PDF"
          aria-label="Anexar foto ou PDF"
          disabled={enviando}
          onClick={() => seletor.current.click()}
        >
          <Icone nome="anexo" tamanho={20} />
        </button>
        <textarea
          rows={1}
          maxLength={arquivo ? 1024 : 4096}
          placeholder={arquivo ? "Legenda (opcional)..." : "Escreva uma mensagem..."}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onPaste={(e) => {
            const colado = [...e.clipboardData.files][0]; // Ctrl+V de um print
            if (colado) {
              e.preventDefault();
              escolher(colado);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) enviar(e); // Enter envia; Shift+Enter pula linha
          }}
        />
        <button
          type="submit"
          className="campo-enviar"
          disabled={(!texto.trim() && !arquivo) || enviando}
          title="Enviar"
          aria-label="Enviar"
        >
          <Icone nome="send" tamanho={18} />
        </button>
      </form>
    </div>
  );
}
