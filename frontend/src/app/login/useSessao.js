import { useEffect, useState } from "react";
import { SESSAO_ENCERRADA } from "../../shared/api/http";
import { entrar, quemEstaLogado, sair } from "./api";

// Quem está logado. usuario: undefined = ainda conferindo; null = ninguém; objeto = logado.
export function useSessao() {
  const [usuario, setUsuario] = useState(undefined);
  const [aviso, setAviso] = useState(null); // ex.: "Sua sessão expirou. Entre de novo."

  // Ao abrir: já existe sessão válida?
  useEffect(() => {
    let ativo = true;
    quemEstaLogado()
      .then((u) => ativo && setUsuario(u))
      .catch(() => ativo && setUsuario(null));
    return () => {
      ativo = false;
    };
  }, []);

  // Qualquer chamada que receber 401 derruba a sessão e volta para o login.
  useEffect(() => {
    function encerrada(evento) {
      setUsuario(null);
      setAviso(evento.detail);
    }
    window.addEventListener(SESSAO_ENCERRADA, encerrada);
    return () => window.removeEventListener(SESSAO_ENCERRADA, encerrada);
  }, []);

  async function fazerLogin(email, senha) {
    const u = await entrar(email, senha); // erro sobe para a tela mostrar
    setAviso(null);
    setUsuario(u);
  }

  async function fazerLogout() {
    try {
      await sair();
    } finally {
      setAviso(null);
      setUsuario(null);
    }
  }

  return { usuario, aviso, fazerLogin, fazerLogout };
}
