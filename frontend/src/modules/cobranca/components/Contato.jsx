import Icone from "../../../shared/components/Icone";

export default function Contato({ email, whatsapp }) {
  return (
    <span className="contatos">
      <span className={email ? "pilula" : "pilula off"} title={email ?? "Sem e-mail"}>
        <Icone nome="mail" tamanho={14} />
        E-mail
      </span>
      <span className={whatsapp ? "pilula zap" : "pilula off"} title={whatsapp ?? "Sem WhatsApp"}>
        <Icone nome="whatsapp" tamanho={14} />
        WhatsApp
      </span>
    </span>
  );
}
