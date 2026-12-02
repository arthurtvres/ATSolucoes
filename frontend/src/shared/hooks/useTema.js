import { useCallback, useEffect, useState } from "react";

const CHAVE = "tema";

function temaSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo === "light" || salvo === "dark") return salvo;
  } catch {
    // sem acesso ao armazenamento do navegador: usa o padrão
  }
  return "dark";
}

// Guarda o tema (escuro/claro) e aplica no <html>.
export function useTema() {
  const [tema, setTema] = useState(temaSalvo);

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
  }, [tema]);

  const alternar = useCallback(() => {
    const novo = tema === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(CHAVE, novo);
    } catch {
      // ignora: o tema só não será lembrado na próxima visita
    }
    setTema(novo);
  }, [tema]);

  return [tema, alternar];
}
