import CobrancaPage from "../modules/cobranca/CobrancaPage";

// Registro dos módulos do ERP.
// Para criar um módulo novo: faça a pasta em src/modules/ e acrescente uma linha aqui.
export const MODULOS = [
  { id: "cobranca", rotulo: "Cobrança", icone: "relogio", pagina: <CobrancaPage /> },
];

export const MODULO_INICIAL = "cobranca";
