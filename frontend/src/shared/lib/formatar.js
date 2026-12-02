export const moeda = (valor) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// "2026-11-21" -> "21/11/2026" (sem new Date, para não errar por fuso horário)
export const data = (iso) => iso.split("-").reverse().join("/");

export const plural = (quantidade, singular, pluralTexto) =>
  `${quantidade} ${quantidade === 1 ? singular : pluralTexto}`;
