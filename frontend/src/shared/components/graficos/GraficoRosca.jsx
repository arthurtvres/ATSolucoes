import "./graficos.css";

const RAIO = 48;
const VOLTA = 2 * Math.PI * RAIO;
const FOLGA = 2; // espaço entre as fatias, para elas não grudarem

// Calcula onde cada fatia começa e o tamanho dela no círculo.
function montarFatias(partes, total) {
  const comValor = partes.filter((p) => p.valor > 0).length;
  const fatias = [];
  let inicio = 0;
  for (const p of partes) {
    const tamanho = total ? (p.valor / total) * VOLTA : 0;
    fatias.push({
      ...p,
      traco: Math.max(tamanho - (comValor > 1 ? FOLGA : 0), 0),
      inicio,
      percentual: total ? Math.round((1000 * p.valor) / total) / 10 : 0,
    });
    inicio += tamanho;
  }
  return fatias;
}

// Gráfico de rosca (pizza com furo) para "parte de um todo", com o número principal no meio.
// partes: [{ rotulo, valor, texto, cor }]  — texto é o valor já formatado (ex.: "R$ 1.200,00").
export default function GraficoRosca({ titulo, partes, centro, centroRotulo }) {
  const total = partes.reduce((soma, p) => soma + p.valor, 0);
  const fatias = montarFatias(partes, total);

  return (
    <figure className="grafico grafico-rosca">
      <figcaption>{titulo}</figcaption>
      <div className="rosca-desenho">
        <svg viewBox="0 0 120 120" role="img" aria-label={titulo}>
          {/* trilho: aparece quando ainda não há dados */}
          <circle cx="60" cy="60" r={RAIO} className="rosca-trilho" />
          {fatias.map((f) =>
            f.traco > 0 ? (
              <circle
                key={f.rotulo}
                cx="60"
                cy="60"
                r={RAIO}
                className="rosca-fatia"
                style={{ stroke: f.cor }}
                strokeDasharray={`${f.traco} ${VOLTA}`}
                strokeDashoffset={-f.inicio}
                transform="rotate(-90 60 60)"
              >
                <title>{`${f.rotulo}: ${f.texto} (${f.percentual}%)`}</title>
              </circle>
            ) : null,
          )}
        </svg>
        <div className="rosca-centro">
          <strong>{total ? centro : "—"}</strong>
          <span>{total ? centroRotulo : "sem dados ainda"}</span>
        </div>
      </div>
      {/* legenda: nome e valor escritos, para a cor nunca ser a única informação */}
      <ul className="legenda">
        {fatias.map((f) => (
          <li key={f.rotulo}>
            <span className="legenda-cor" style={{ background: f.cor }} />
            <span className="legenda-rotulo">{f.rotulo}</span>
            <span className="legenda-valor">
              {f.texto} <small>({f.percentual}%)</small>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
