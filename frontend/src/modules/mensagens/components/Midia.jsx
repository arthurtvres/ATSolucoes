import { urlMidia } from "../api";
import { ROTULO_MIDIA } from "../formato";

// O arquivo dentro do balão: foto, PDF, áudio ou vídeo. Clicar abre numa aba nova.
export default function Midia({ mensagem: m }) {
  if (!m.midia_id) {
    return ROTULO_MIDIA[m.tipo] ? <span className="balao-anexo">{ROTULO_MIDIA[m.tipo]}</span> : null;
  }
  const url = urlMidia(m.midia_id);

  if (m.tipo === "imagem" || m.tipo === "figurinha") {
    return (
      <a href={url} target="_blank" rel="noreferrer" className={m.tipo === "figurinha" ? "balao-foto figurinha" : "balao-foto"}>
        <img src={url} alt={m.texto || "Foto"} loading="lazy" />
      </a>
    );
  }
  if (m.tipo === "audio") return <audio className="balao-audio" controls preload="none" src={url} />;
  if (m.tipo === "video") return <video className="balao-video" controls preload="metadata" src={url} />;

  return (
    <a href={url} target="_blank" rel="noreferrer" className="balao-anexo balao-arquivo" title="Abrir arquivo">
      <span className="arquivo-icone">PDF</span>
      <span className="arquivo-nome">{m.midia_nome || "Documento"}</span>
    </a>
  );
}
