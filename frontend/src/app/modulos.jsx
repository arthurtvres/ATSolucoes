import CobrancaPage from "../modules/cobranca/CobrancaPage";
import { SECOES_COBRANCA } from "../modules/cobranca/secoes";
import MensagensPage from "../modules/mensagens/MensagensPage";

// Registro dos módulos do ERP.
// Para criar um módulo novo: faça a pasta em src/modules/ e acrescente uma linha aqui.
// "secoes" viram subitens no menu lateral; a página recebe a seção escolhida.
export const MODULOS = [
  { id: "cobranca", rotulo: "Cobrança", icone: "relogio", secoes: SECOES_COBRANCA, Pagina: CobrancaPage },
  { id: "mensagens", rotulo: "Mensagens", icone: "conversa", Pagina: MensagensPage },
];

export const MODULO_INICIAL = "cobranca";
