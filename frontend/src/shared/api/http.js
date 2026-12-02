export const API = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

// Faz a chamada à API e devolve o JSON. Qualquer módulo usa esta função.
export async function pedir(caminho, opcoes) {
  const resposta = await fetch(`${API}${caminho}`, opcoes);
  if (!resposta.ok) {
    throw new Error(`Erro ${resposta.status} ao chamar ${caminho}`);
  }
  return resposta.json();
}
