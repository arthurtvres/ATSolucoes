import "./graficos.css";

// Gráfico de barras verticais, uma série só (uma cor). O número fica escrito em cima de cada barra.
// barras: [{ rotulo, valor, texto, dica }]  — texto: o que aparece em cima; dica: o que aparece ao passar o mouse.
export default function GraficoBarras({ titulo, barras }) {
  const maior = Math.max(...barras.map((b) => b.valor), 0);

  return (
    <figure className="grafico grafico-barras">
      {titulo && <figcaption>{titulo}</figcaption>}
      <div className="barras-area" role="img" aria-label={titulo}>
        {barras.map((b) => (
          <div key={b.rotulo} className="barra-coluna" title={b.dica}>
            <span className="barra-valor">{b.texto}</span>
            <span className="barra-trilho">
              <span
                className="barra"
                style={{ height: maior ? `${(100 * b.valor) / maior}%` : "0%" }}
              />
            </span>
            <span className="barra-rotulo">{b.rotulo}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
