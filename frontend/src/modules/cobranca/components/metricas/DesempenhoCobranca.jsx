import { useEffect, useState } from "react";
import GraficoBarras from "../../../../shared/components/graficos/GraficoBarras";
import GraficoRosca from "../../../../shared/components/graficos/GraficoRosca";
import { moeda, plural } from "../../../../shared/lib/formatar";
import { lerMetricas } from "../../api";

const ETAPAS = ["1º e-mail", "2º e-mail", "3º e-mail ou mais"];

function Indicador({ rotulo, valor, destaque }) {
  return (
    <div className="kpi">
      <span>{rotulo}</span>
      <strong className={destaque ? "kpi-destaque" : undefined}>{valor}</strong>
    </div>
  );
}

// Card "Desempenho da cobrança": os números principais e a recuperação por tentativa.
export default function DesempenhoCobranca({ clienteId }) {
  const [metricas, setMetricas] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    let ativo = true;
    lerMetricas(clienteId)
      .then((m) => {
        if (!ativo) return;
        setMetricas(m);
        setErro(null);
      })
      .catch((e) => ativo && setErro(e.message));
    return () => {
      ativo = false;
    };
  }, [clienteId]);

  if (erro) return <div className="cartao aviso-erro">{erro}</div>;
  if (!metricas) return <p className="vazio">Carregando...</p>;

  const faixas = metricas.por_quantidade_de_emails.map((f, i) => ({ ...f, rotulo: ETAPAS[i] }));
  const melhor = faixas.reduce((a, b) => (b.titulos > a.titulos ? b : a), faixas[0]);
  const semEnvio = metricas.emails_enviados === 0;
  const emAbertoQtd = metricas.titulos_cobrados - metricas.titulos_pagos;
  const emAbertoValor = Math.max(metricas.valor_cobrado - metricas.valor_recuperado, 0);
  const percentualValor = metricas.valor_cobrado
    ? Math.round((1000 * metricas.valor_recuperado) / metricas.valor_cobrado) / 10
    : 0;

  return (
    <section className="cartao config-card">
      <header>
        <h2>Desempenho da cobrança</h2>
      </header>

      {semEnvio && (
        <p className="aviso-teste">
          {clienteId
            ? "Este cliente ainda não recebeu nenhuma cobrança de verdade."
            : "Ainda não houve envio de verdade. Enquanto o modo teste estiver ligado, os números ficam zerados."}
        </p>
      )}

      <div className="kpis">
        <Indicador rotulo="Valor recuperado" valor={moeda(metricas.valor_recuperado)} destaque />
        <Indicador rotulo="Taxa de recuperação" valor={`${metricas.taxa_pagamento}%`} />
        <Indicador rotulo="Títulos cobrados" valor={metricas.titulos_cobrados} />
        <Indicador rotulo="E-mails enviados" valor={metricas.emails_enviados} />
      </div>

      <p className="kpi-secundario">
        Tempo médio até o pagamento:{" "}
        <b>
          {metricas.dias_medios_ate_pagar === null
            ? "—"
            : `${metricas.dias_medios_ate_pagar} dias depois do 1º e-mail`}
        </b>
      </p>

      <div className="config-separador" />

      {/* Pizza: quanto do que foi cobrado já foi pago (em títulos e em dinheiro) */}
      <div className="graficos-lado-a-lado">
        <GraficoRosca
          titulo="Títulos cobrados"
          centro={`${metricas.taxa_pagamento}%`}
          centroRotulo="foram pagos"
          partes={[
            {
              rotulo: "Pagos depois da cobrança",
              valor: metricas.titulos_pagos,
              texto: plural(metricas.titulos_pagos, "título", "títulos"),
              cor: "var(--grafico-pago)",
            },
            {
              rotulo: "Ainda em aberto",
              valor: emAbertoQtd,
              texto: plural(emAbertoQtd, "título", "títulos"),
              cor: "var(--grafico-aberto)",
            },
          ]}
        />
        <GraficoRosca
          titulo="Valor cobrado"
          centro={`${percentualValor}%`}
          centroRotulo="do valor recuperado"
          partes={[
            {
              rotulo: "Recuperado",
              valor: metricas.valor_recuperado,
              texto: moeda(metricas.valor_recuperado),
              cor: "var(--grafico-pago)",
            },
            {
              rotulo: "Ainda em aberto",
              valor: emAbertoValor,
              texto: moeda(emAbertoValor),
              cor: "var(--grafico-aberto)",
            },
          ]}
        />
      </div>

      <div className="config-separador" />

      <div>
        <h3 className="config-subtitulo">Recuperação por tentativa</h3>
        <p className="config-descricao">
          Quantos títulos foram pagos depois do 1º, do 2º e do 3º e-mail (ou mais).
        </p>
      </div>

      <GraficoBarras
        titulo="Títulos pagos por tentativa"
        barras={faixas.map((f) => ({
          rotulo: f.rotulo,
          valor: f.titulos,
          texto: `${f.titulos} · ${f.percentual}%`,
          dica: `${f.rotulo}: ${plural(f.titulos, "título pago", "títulos pagos")} (${f.percentual}% dos pagos)`,
        }))}
      />

      <p className="kpi-secundario">
        {metricas.titulos_pagos === 0 ? (
          "Ainda não há títulos pagos depois de uma cobrança."
        ) : (
          <>
            A etapa que mais recupera é o <b>{melhor.rotulo}</b>: {melhor.percentual}% dos títulos
            pagos.
          </>
        )}
      </p>
    </section>
  );
}
