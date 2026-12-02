const MODOS = [
  { valor: "cliente", rotulo: "Por cliente" },
  { valor: "data", rotulo: "Por data de vencimento" },
  { valor: "nenhum", rotulo: "Sem agrupar" },
];

// Três botões lado a lado para escolher como a lista é agrupada.
export default function AgruparPor({ modo, onModo }) {
  return (
    <div className="segmentos" role="group" aria-label="Agrupar por">
      {MODOS.map((m) => (
        <button
          key={m.valor}
          className={modo === m.valor ? "segmento ativo" : "segmento"}
          aria-pressed={modo === m.valor}
          onClick={() => onModo(m.valor)}
        >
          {m.rotulo}
        </button>
      ))}
    </div>
  );
}
