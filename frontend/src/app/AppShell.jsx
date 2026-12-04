import { useState } from "react";
import Layout from "../layout/Layout";
import { useMenuRecolhido } from "../shared/hooks/useMenuRecolhido";
import { useTema } from "../shared/hooks/useTema";
import TelaLogin from "./login/TelaLogin";
import { useSessao } from "./login/useSessao";
import { MODULO_INICIAL, MODULOS } from "./modulos";

const primeiraSecao = (moduloId) => MODULOS.find((m) => m.id === moduloId)?.secoes?.[0]?.id ?? null;

// Sem login: tela de entrada. Com login: a moldura do ERP com o módulo escolhido.
export default function AppShell() {
  const { usuario, aviso, fazerLogin, fazerLogout } = useSessao();
  const [atual, setAtual] = useState(MODULO_INICIAL);
  const [secao, setSecao] = useState(() => primeiraSecao(MODULO_INICIAL));
  const [tema, alternarTema] = useTema();
  const [recolhido, alternarRecolhido] = useMenuRecolhido();

  if (usuario === undefined) return null; // conferindo a sessão (é rápido)
  if (usuario === null) return <TelaLogin onEntrar={fazerLogin} aviso={aviso} />;

  const modulo = MODULOS.find((m) => m.id === atual);
  const Pagina = modulo.Pagina;

  // Clique no menu: módulo (vai para a 1ª seção dele) ou subitem (vai direto para a seção).
  function navegar(moduloId, secaoId) {
    setAtual(moduloId);
    setSecao(secaoId ?? primeiraSecao(moduloId));
  }

  return (
    <Layout
      modulos={MODULOS}
      atual={atual}
      secao={secao}
      onNavegar={navegar}
      tema={tema}
      onAlternarTema={alternarTema}
      recolhido={recolhido}
      onAlternarRecolhido={alternarRecolhido}
      usuario={usuario}
      onSair={fazerLogout}
    >
      <Pagina secao={secao} onMudarSecao={setSecao} />
    </Layout>
  );
}
