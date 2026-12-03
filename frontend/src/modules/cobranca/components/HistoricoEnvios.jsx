import { useCallback, useEffect, useState } from "react";
import { moeda } from "../../../shared/lib/formatar";
import { lerEnvios, lerMetricas } from "../api";

// "2026-12-03T16:54:22" -> "03/12/2026 16:54"
const dataHora = (iso) => {
  const [dia, hora] = iso.split("T");
  return `${dia.split("-").reverse().join("/")} ${hora.slice(0, 5)}`;
};

function Metrica({ rotulo, valor, detalhe }) {
  return (
    <div className="cartao metrica">
      <span>{rotulo}</span>
      <strong>{valor}</strong>
      {detalhe && <small>{detalhe}</small>}
    </div>
  );
}

// Aba Histórico: o resultado da cobrança (métricas) e a lista de e-mails enviados.
export default function HistoricoEnvios() {
  const [metricas, setMetricas] = useState(null);
  const [envios, setEnvios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const buscar = useCallback(() => Promise.all([lerMetricas(), lerEnvios(100)]), []);

  useEffect(() => {
    let ativo = true;
    buscar()
      .then(([m, e]) => {
        if (!ativo) return;
        setMetricas(m);
        setEnvios(e);
      })
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [buscar]);

  async function atualizar() {
    setCarregando(true);
    setErro(null);
    try {
      const [m, e] = await buscar();
      setMetricas(m);
      setEnvios(e);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  if (erro) return <div className="cartao aviso-erro">{erro}</div>;
  if (!metricas) return <p className="vazio">Carregando...</p>;

  const semEnvioReal = metricas.emails_enviados === 0;

  return (
    <>
      <section className="cartao config-card">
        <header className="historico-topo">
          <div>
            <h2>Resultado da cobrança</h2>
            <p className="config-descricao">
              Títulos cobrados por e-mail e quantos foram pagos depois. Conta só os e-mails
              enviados de verdade (fora do modo teste).
            </p>
          </div>
          <button className="botao-pill" onClick={atualizar} disabled={carregando}>
            {carregando ? "Atualizando..." : "Atualizar"}
          </button>
        </header>

        {semEnvioReal && (
          <p className="aviso-teste">
            Ainda não houve envio de verdade. Enquanto o modo teste estiver ligado, as métricas
            ficam zeradas.
          </p>
        )}

        <div className="metricas-grade">
          <Metrica rotulo="E-mails enviados" valor={metricas.emails_enviados} />
          <Metrica
            rotulo="Títulos cobrados"
            valor={metricas.titulos_cobrados}
            detalhe={moeda(metricas.valor_cobrado)}
          />
          <Metrica
            rotulo="Pagos depois da cobrança"
            valor={`${metricas.taxa_pagamento}%`}
            detalhe={`${metricas.titulos_pagos} de ${metricas.titulos_cobrados} títulos`}
          />
          <Metrica rotulo="Valor recuperado" valor={moeda(metricas.valor_recuperado)} />
          <Metrica
            rotulo="Tempo médio até pagar"
            valor={metricas.dias_medios_ate_pagar === null ? "—" : `${metricas.dias_medios_ate_pagar} dias`}
            detalhe="depois do 1º e-mail"
          />
        </div>

        <div className="config-separador" />
        <h3 className="config-subtitulo">Títulos pagos, por quantidade de e-mails</h3>
        <div className="faixas">
          {metricas.por_quantidade_de_emails.map((f) => (
            <div key={f.emails} className="faixa">
              <span className="faixa-rotulo">{f.emails}</span>
              <span className="faixa-barra">
                <span style={{ width: `${f.percentual}%` }} />
              </span>
              <span className="faixa-valor">
                {f.percentual}% · {f.titulos} {f.titulos === 1 ? "título" : "títulos"}
              </span>
            </div>
          ))}
        </div>

        {metricas.por_cliente.length > 0 && (
          <>
            <div className="config-separador" />
            <h3 className="config-subtitulo">Por cliente</h3>
            <div className="tabela-rolagem">
              <table className="detalhe-tabela historico-tabela">
                <thead>
                  <tr>
                    <th>Cód.</th>
                    <th>Cliente</th>
                    <th className="num">E-mails</th>
                    <th className="num">Títulos cobrados</th>
                    <th className="num">Quitados depois</th>
                    <th className="num">Valor recuperado</th>
                  </tr>
                </thead>
                <tbody>
                  {metricas.por_cliente.map((c) => (
                    <tr key={c.codigo}>
                      <td className="cod">{c.codigo}</td>
                      <td>{c.cliente}</td>
                      <td className="num">{c.emails_enviados}</td>
                      <td className="num">{c.titulos_cobrados}</td>
                      <td className="num">{c.titulos_pagos}</td>
                      <td className="num">{moeda(c.valor_recuperado)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="cartao config-card">
        <header>
          <h2>E-mails enviados</h2>
          <p className="config-descricao">Os últimos 100 envios, do mais recente para o mais antigo.</p>
        </header>

        {envios.length === 0 ? (
          <p className="estado-vazio">Nenhum e-mail enviado ainda.</p>
        ) : (
          <div className="tabela-rolagem">
            <table className="detalhe-tabela historico-tabela">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Cód.</th>
                  <th>Cliente</th>
                  <th>Enviado para</th>
                  <th className="num">Títulos</th>
                  <th className="num">Total</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {envios.map((e) => (
                  <tr key={e.id}>
                    <td>{dataHora(e.data_hora)}</td>
                    <td className="cod">{e.codigo_cliente}</td>
                    <td>{e.cliente}</td>
                    <td>{e.destino}</td>
                    <td className="num">{e.qtd_titulos}</td>
                    <td className="num">{moeda(e.total ?? 0)}</td>
                    <td>
                      <span className={e.status === "enviado" ? "chip-status ok" : "chip-status erro"} title={e.erro || ""}>
                        {e.status === "enviado" ? "Enviado" : "Erro"}
                      </span>
                      {e.modo_teste === 1 && <span className="chip-status teste">Teste</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
