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

export const gravarDiasParaCobrar = (dias) =>
  pedir("/configuracoes/dias-para-cobrar", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dias }),
  });
