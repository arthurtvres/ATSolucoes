import Icone from "../../../shared/components/Icone";

// Abre a janela de envio (lá a pessoa escolhe e-mail ou WhatsApp).
// Desligado só se NENHUM canal dá: sem contato, ou cobrado há pouco nos dois.
// liberado = { email: "10/12/2026" | null, whatsapp: ... } (data em que destrava)
export default function BotaoEnviar({ email, whatsapp, liberado = {}, onClick }) {
  const emailPode = Boolean(email) && !liberado.email;
  const zapPode = Boolean(whatsapp) && !liberado.whatsapp;
  const pode = emailPode || zapPode;

  let dica = "Enviar cobrança (e-mail ou WhatsApp)";
  if (!email && !whatsapp) dica = "Cliente sem e-mail e sem WhatsApp cadastrados";
  else if (!pode) {
    const datas = [liberado.email, liberado.whatsapp].filter(Boolean).sort();
    dica = `Já cobrado. Nova cobrança liberada em ${datas[0]}`;
  }

  return (
    <button
      className="botao botao-contorno botao-enviar"
      disabled={!pode}
      title={dica}
      onClick={(evento) => {
        evento.stopPropagation(); // não abre/fecha a linha da tabela
        onClick();
      }}
    >
      <Icone nome="send" tamanho={15} />
      Enviar mensagem
    </button>
  );
}
