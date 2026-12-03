export const API = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

// Faz a chamada à API e devolve o JSON. Qualquer módulo usa esta função.
// Se der erro, a mensagem já vem em português para mostrar na tela.
export async function pedir(caminho, opcoes) {
  let resposta;
  try {
    resposta = await fetch(`${API}${caminho}`, opcoes);
  } catch {
    throw new Error("Não deu para falar com o servidor do sistema. Confira se o backend está ligado.");
  }

  if (!resposta.ok) {
    let mensagem = `Erro ${resposta.status} ao chamar ${caminho}`;
    try {
      const corpo = await resposta.json();
      if (typeof corpo?.detail === "string") mensagem = corpo.detail; // mensagem do backend
    } catch {
      // resposta sem JSON: fica a mensagem padrão
    }
    throw new Error(mensagem);
  }
  return resposta.json();
}
