// A logo fica em public/logo.svg. Para trocar pelo arquivo original, salve por cima
// (se for .png, troque a extensão aqui embaixo). Se o arquivo não existir, o espaço fica vazio.
const ARQUIVO_LOGO = "/logo.svg";

export default function Logo() {
  return (
    <img
      className="logo"
      src={ARQUIVO_LOGO}
      alt="Logo da empresa"
      onError={(evento) => {
        evento.currentTarget.style.display = "none";
      }}
    />
  );
}
