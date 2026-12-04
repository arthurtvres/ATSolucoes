// Endereço do backend. Padrão "/api": mesmo endereço da tela (o Vite/Nginx repassa).
export const API = import.meta.env.VITE_API_URL ?? "/api";

// Avisa o app que a sessão acabou (expirou ou saiu): a tela volta para o login.
export const SESSAO_ENCERRADA = "sessao-encerrada";

// Faz a chamada à API e devolve o JSON. Qualquer módulo usa esta função.
// Se der erro, a mensagem já vem em português para mostrar na tela.
export async function pedir(caminho, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(`${API}${caminho}`, { credentials: "include", ...opcoes });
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
    // 401 fora do login = sessão vencida: avisa o app para mostrar a tela de login.
    if (resposta.status === 401 && !caminho.startsWith("/auth/")) {
      window.dispatchEvent(new CustomEvent(SESSAO_ENCERRADA, { detail: mensagem }));
    }
    throw new Error(mensagem);
  }
  return resposta.json();
}
