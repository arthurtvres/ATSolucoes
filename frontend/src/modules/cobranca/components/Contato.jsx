import Icone from "../../../shared/components/Icone";

// Logo do WhatsApp: balão verde com o telefone branco.
function LogoWhatsapp() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 21l1.6-4.6A8.5 8.5 0 1 1 8 19.6L3 21z" fill="#25D366" stroke="#25D366" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2L9 9.5z" fill="#fff" />
    </svg>
  );
}

// X vermelho por cima do ícone quando o cliente não tem aquele contato.
function SemContato() {
  return (
    <svg className="sem-contato" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="6" fill="#ef4444" />
      <path d="M3.8 3.8l4.4 4.4M8.2 3.8l-4.4 4.4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

// Só os ícones. Passar o mouse mostra o e-mail / número. Apagado = cliente não tem.
export default function Contato({ email, whatsapp }) {
  return (
    <span className="contatos">
      <span
        className={email ? "contato-icone" : "contato-icone off"}
        title={email ?? "Sem e-mail"}
        aria-label={email ? `E-mail: ${email}` : "Sem e-mail"}
      >
        <Icone nome="mail" tamanho={16} />
        {!email && <SemContato />}
      </span>
      <span
        className={whatsapp ? "contato-icone" : "contato-icone off"}
        title={whatsapp ?? "Sem WhatsApp"}
        aria-label={whatsapp ? `WhatsApp: ${whatsapp}` : "Sem WhatsApp"}
      >
        <LogoWhatsapp />
        {!whatsapp && <SemContato />}
      </span>
    </span>
  );
}
