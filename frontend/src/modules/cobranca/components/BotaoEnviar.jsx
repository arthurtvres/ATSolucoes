import Icone from "../../../shared/components/Icone";

// Abre a confirmação de envio.
// Desligado se o cliente não tem e-mail, ou se foi cobrado há pouco (liberadoEm = data em que libera).
export default function BotaoEnviar({ email, liberadoEm, onClick }) {
  const travado = Boolean(liberadoEm);
  const dica = !email
    ? "Cliente sem e-mail cadastrado"
    : travado
      ? `Já cobrado. Nova cobrança liberada em ${liberadoEm}`
      : `Enviar cobrança por e-mail para ${email}`;

  return (
    <button
      className="botao botao-contorno botao-enviar"
      disabled={!email || travado}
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
