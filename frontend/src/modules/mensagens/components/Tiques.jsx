// Os "risquinhos" do WhatsApp: ✓ enviado, ✓✓ entregue, ✓✓ azul lido, ! vermelho não entregue.
const TEXTO = { enviado: "Enviado", entregue: "Entregue", lido: "Lido", falhou: "Não entregue" };

export default function Tiques({ status, erro }) {
  if (!status) return null;
  if (status === "falhou") {
    return (
      <span className="tiques falhou" title={erro ? `Não entregue: ${erro}` : "Não entregue"} aria-label="Não entregue">
        !
      </span>
    );
  }
  const duplo = status !== "enviado";
  return (
    <span className={`tiques ${status}`} title={TEXTO[status]} aria-label={TEXTO[status]}>
      <svg width={duplo ? 18 : 12} height="12" viewBox={duplo ? "0 0 18 12" : "0 0 12 12"} aria-hidden="true">
        <path d="M1 6.5l3.2 3.2L11 2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        {duplo && (
          <path d="M7.5 9.2l.5.5L15 2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </span>
  );
}
