import CobrancaPage from "../modules/cobranca/CobrancaPage";
import { SECOES_COBRANCA } from "../modules/cobranca/secoes";

// Registro dos módulos do ERP.
// Para criar um módulo novo: faça a pasta em src/modules/ e acrescente uma linha aqui.
// "secoes" viram subitens no menu lateral; a página recebe a seção escolhida.
export const MODULOS = [
  { id: "cobranca", rotulo: "Cobrança", icone: "relogio", secoes: SECOES_COBRANCA, Pagina: CobrancaPage },
];

export const MODULO_INICIAL = "cobranca";
