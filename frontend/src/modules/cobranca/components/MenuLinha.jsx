import { useEffect, useRef, useState } from "react";
import Icone from "../../../shared/components/Icone";
import { urlPdfCliente } from "../api";

// Menu "⋮" da linha. Por enquanto só copia os contatos do cliente.
export default function MenuLinha({ clienteId, empresaId, email, whatsapp }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    const fecharFora = (evento) => {
      if (caixa.current && !caixa.current.contains(evento.target)) setAberto(false);
    };
    document.addEventListener("mousedown", fecharFora);
    return () => document.removeEventListener("mousedown", fecharFora);
  }, [aberto]);

  function gerarPdf() {
    window.open(urlPdfCliente(clienteId, empresaId), "_blank", "noopener");
    setAberto(false);
  }

  function copiar(texto) {
    navigator.clipboard?.writeText(texto);
    setAberto(false);
  }

  return (
    <div className="menu-linha" ref={caixa}>
      <button className="icone-botao" onClick={() => setAberto(!aberto)} aria-label="Mais ações">
        <Icone nome="dots" tamanho={18} />
      </button>
      {aberto && (
        <div className="popover" role="menu">
          <button role="menuitem" onClick={gerarPdf}>
            Gerar PDF dos títulos
          </button>
          <button role="menuitem" disabled={!email} onClick={() => copiar(email)}>
            Copiar e-mail
          </button>
          <button role="menuitem" disabled={!whatsapp} onClick={() => copiar(whatsapp)}>
            Copiar WhatsApp
          </button>
        </div>
      )}
    </div>
  );
}
