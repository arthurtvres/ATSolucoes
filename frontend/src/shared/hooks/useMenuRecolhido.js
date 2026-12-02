import { useCallback, useState } from "react";

const CHAVE = "menuRecolhido";

function lerSalvo() {
  try {
    return localStorage.getItem(CHAVE) === "1";
  } catch {
    return false;
  }
}

// Guarda se o menu lateral está recolhido (só ícones). Lembra a escolha na próxima visita.
export function useMenuRecolhido() {
  const [recolhido, setRecolhido] = useState(lerSalvo);

  const alternar = useCallback(() => {
    const novo = !recolhido;
    try {
      localStorage.setItem(CHAVE, novo ? "1" : "0");
    } catch {
      // ignora: a escolha só não será lembrada
    }
    setRecolhido(novo);
  }, [recolhido]);

  return [recolhido, alternar];
}
