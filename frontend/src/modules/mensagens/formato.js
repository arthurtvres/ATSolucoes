// Datas e telefones do jeito que as pessoas leem.

const DIAS = ["Dom.", "Seg.", "Ter.", "Qua.", "Qui.", "Sex.", "Sáb."];

const semHora = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// "2026-12-03T22:32:18" -> "Hoje" / "Ontem" / "Seg., 30/11"
export function dia(iso) {
  const d = new Date(iso);
  const dias = Math.round((semHora(new Date()) - semHora(d)) / 86400000);
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Ontem";
  return `${DIAS[d.getDay()]}, ${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
}

// "2026-12-03T22:32:18" -> "22:32"
export const hora = (iso) => iso.slice(11, 16);

// "5599981590159" -> "(99) 98159-0159"
export const telefone = (n) =>
  /^55\d{11}$/.test(n ?? "") ? `(${n.slice(2, 4)}) ${n.slice(4, 9)}-${n.slice(9)}` : n;

// Como cada tipo de arquivo aparece quando não tem legenda (lista de conversas).
export const ROTULO_MIDIA = {
  imagem: "📷 Foto",
  audio: "🎤 Áudio",
  video: "🎬 Vídeo",
  documento: "📄 Documento",
  figurinha: "Figurinha",
  localizacao: "📍 Localização",
  contato: "👤 Contato",
};

// Uma linha de resumo da mensagem: "📷 Foto: legenda", "📄 boleto.pdf", "Bom dia".
export function resumo(m) {
  const rotulo = m.tipo === "documento" && m.midia_nome ? `📄 ${m.midia_nome}` : ROTULO_MIDIA[m.tipo];
  const texto = (m.texto ?? "").split("\n")[0];
  if (rotulo && texto) return `${rotulo}: ${texto}`;
  return rotulo || texto;
}
