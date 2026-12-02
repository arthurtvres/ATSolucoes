import { useState } from "react";
import Layout from "../layout/Layout";
import { useMenuRecolhido } from "../shared/hooks/useMenuRecolhido";
import { useTema } from "../shared/hooks/useTema";
import { MODULO_INICIAL, MODULOS } from "./modulos";

// Decide qual módulo aparece dentro da moldura do ERP.
export default function AppShell() {
  const [atual, setAtual] = useState(MODULO_INICIAL);
  const [tema, alternarTema] = useTema();
  const [recolhido, alternarRecolhido] = useMenuRecolhido();

  const modulo = MODULOS.find((m) => m.id === atual);

  return (
    <Layout
      modulos={MODULOS}
      atual={atual}
      onSelecionar={setAtual}
      tema={tema}
      onAlternarTema={alternarTema}
      recolhido={recolhido}
      onAlternarRecolhido={alternarRecolhido}
    >
      {modulo.pagina}
    </Layout>
  );
}
