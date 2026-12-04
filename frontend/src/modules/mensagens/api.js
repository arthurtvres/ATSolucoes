import { API, pedir } from "../../shared/api/http";

const json = (corpo) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(corpo),
});

export const listarConversas = () => pedir("/mensagens/conversas");
export const abrirConversa = (telefone) => pedir(`/mensagens/conversas/${telefone}`);
export const marcarLida = (telefone) => pedir(`/mensagens/conversas/${telefone}/lida`, { method: "POST" });
export const responder = (telefone, texto) => pedir(`/mensagens/conversas/${telefone}`, json({ texto }));
export const enviarCobranca = (telefone) =>
  pedir(`/mensagens/conversas/${telefone}/cobranca`, { method: "POST" });
export const lerStatus = () => pedir("/mensagens/status");

// Foto ou PDF, com legenda opcional.
export function enviarArquivo(telefone, arquivo, legenda) {
  const corpo = new FormData();
  corpo.append("arquivo", arquivo);
  corpo.append("legenda", legenda ?? "");
  return pedir(`/mensagens/conversas/${telefone}/arquivo`, { method: "POST", body: corpo });
}

// Endereço de uma foto/PDF/áudio da conversa (para <img>, <audio> ou abrir numa aba).
export const urlMidia = (midiaId) => `${API}/mensagens/conversas/midia/${midiaId}`;
