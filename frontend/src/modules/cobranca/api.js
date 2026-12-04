import { API, pedir } from "../../shared/api/http";

// Endereço do PDF com os títulos em atraso de um cliente (abre numa aba nova).
// Com empresaId, o PDF traz só os títulos daquela empresa.
export const urlPdfCliente = (clienteId, empresaId) =>
  `${API}/relatorios/clientes/${clienteId}/titulos-em-atraso.pdf` +
  (empresaId ? `?empresa_id=${empresaId}` : "");

export const buscarEmpresas = () => pedir("/empresas");

// Máximo de títulos pedidos de uma vez. Se a lista chegar nesse número, está cortada.
export const LIMITE_TITULOS = 10000;

export const buscarTitulos = () => pedir(`/titulos/em-atraso?limite=${LIMITE_TITULOS}`);

export const lerDiasParaCobrar = () => pedir("/configuracoes/dias-para-cobrar");

// Pesquisa clientes por código ou nome (lista de sugestões).
export const pesquisarClientes = (termo) =>
  pedir(`/clientes/pesquisa?termo=${encodeURIComponent(termo)}&limite=50`);

// ---------- clientes que não recebem cobrança ----------
export const listarBloqueados = () => pedir("/configuracoes/clientes-bloqueados");

export const bloquearCliente = (codigo, motivo) =>
  pedir("/configuracoes/clientes-bloqueados", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ codigo, motivo }),
  });

export const desbloquearCliente = (clienteId) =>
  pedir(`/configuracoes/clientes-bloqueados/${clienteId}`, { method: "DELETE" });

// ---------- intervalo entre cobranças do mesmo cliente ----------
export const lerDiasEntreCobrancas = () => pedir("/configuracoes/dias-entre-cobrancas");

export const gravarDiasEntreCobrancas = (dias) =>
  pedir("/configuracoes/dias-entre-cobrancas", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dias }),
  });

// ---------- histórico e métricas ----------
// {email: {cliente_id: última cobrança}, whatsapp: {...}}
export const lerUltimosEnvios = () => pedir("/mensagens/ultimos-envios");

// Pede ao backend para perguntar ao Brevo se os e-mails pendentes chegaram.
export const atualizarEntregas = () => pedir("/mensagens/atualizar-entregas", { method: "POST" });
// Métricas gerais; com clienteId, só daquele cliente.
export const lerMetricas = (clienteId) =>
  pedir("/mensagens/metricas" + (clienteId ? `?cliente_id=${clienteId}` : ""));

// Histórico de envios com filtros: { pagina, por_pagina, data_inicio, data_fim,
// cliente_id, status, modo, busca }. Campos vazios são ignorados.
export function buscarEnvios(filtros) {
  const parametros = new URLSearchParams();
  for (const [chave, valor] of Object.entries(filtros)) {
    if (valor !== null && valor !== undefined && valor !== "") parametros.set(chave, valor);
  }
  return pedir(`/mensagens/envios?${parametros}`);
}

// ---------- mensagens ----------
// Como o envio está configurado (modo teste ligado? para onde vai?).
export const lerStatusMensagens = () => pedir("/mensagens/status");

// Envia a cobrança por e-mail para o cliente (no modo teste, vai para o e-mail de teste).
export const enviarEmailCliente = (clienteId, empresaId) =>
  pedir(
    `/mensagens/email/clientes/${clienteId}` + (empresaId ? `?empresa_id=${empresaId}` : ""),
    { method: "POST" },
  );

// Envia a cobrança pelo WhatsApp (no modo teste, vai para o número de teste).
export const enviarWhatsappCliente = (clienteId, empresaId) =>
  pedir(
    `/mensagens/whatsapp/clientes/${clienteId}` + (empresaId ? `?empresa_id=${empresaId}` : ""),
    { method: "POST" },
  );

// Texto do WhatsApp como o cliente vai ver (sem enviar).
export const previaWhatsapp = (clienteId, empresaId) =>
  pedir(`/mensagens/whatsapp/clientes/${clienteId}/previa` + (empresaId ? `?empresa_id=${empresaId}` : ""));

export const gravarDiasParaCobrar = (dias) =>
  pedir("/configuracoes/dias-para-cobrar", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dias }),
  });
