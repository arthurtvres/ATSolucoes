import Icone from "../../../shared/components/Icone";

// O envio de mensagens ainda não existe no backend, por isso o botão fica desligado.
export default function BotaoEnviar({ semContato }) {
  return (
    <button
      className="botao botao-contorno botao-enviar"
      disabled
      title={semContato ? "Cliente sem e-mail e sem WhatsApp" : "Envio ainda não implementado"}
    >
      <Icone nome="send" tamanho={15} />
      Enviar mensagem
    </button>
  );
}
