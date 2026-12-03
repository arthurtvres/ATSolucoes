import { Fragment, useState } from "react";
import Icone from "../../../shared/components/Icone";
import { data, moeda, plural } from "../../../shared/lib/formatar";
import ColunaOrdenavel from "./ColunaOrdenavel";
import DetalheTitulos from "./DetalheTitulos";

// Visão por data: uma linha por data de vencimento.
export default function TabelaDatas({ grupos, ordem, onOrdenar }) {
  const [abertos, setAbertos] = useState(() => new Set());

  function alternar(chave) {
    setAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(chave)) novo.delete(chave);
      else novo.add(chave);
      return novo;
    });
  }

  return (
    <div className="tabela-rolagem">
      <table className="tabela">
        <thead>
          <tr>
            <th className="col-seta"></th>
            <ColunaOrdenavel campo="vencimento" ordem={ordem} onOrdenar={onOrdenar}>
              Vencimento
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="clientes" ordem={ordem} onOrdenar={onOrdenar}>
              Clientes
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="total" ordem={ordem} onOrdenar={onOrdenar} className="num">
              Total em atraso
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="qtd" ordem={ordem} onOrdenar={onOrdenar}>
              Qtd. títulos
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="media" ordem={ordem} onOrdenar={onOrdenar}>
              Dias de atraso
            </ColunaOrdenavel>
          </tr>
        </thead>
        <tbody>
          {grupos.map((g) => {
            const aberto = abertos.has(g.chave);
            return (
              <Fragment key={g.chave}>
                <tr className={aberto ? "linha aberta" : "linha"} onClick={() => alternar(g.chave)}>
                  <td className="col-seta">
                    <button className="icone-botao seta" aria-expanded={aberto} aria-label="Ver títulos">
                      <Icone nome="chevronRight" tamanho={16} />
                    </button>
                  </td>
                  <td className="nome">{data(g.vencimento)}</td>
                  <td>{plural(g.clientes, "cliente", "clientes")}</td>
                  <td className="num forte">{moeda(g.total)}</td>
                  <td>{plural(g.titulos.length, "título", "títulos")}</td>
                  <td>{plural(g.media, "dia", "dias")}</td>
                </tr>
                {aberto && (
                  <tr className="detalhe">
                    <td colSpan={6}>
                      <DetalheTitulos titulos={g.titulos} mostrarCliente />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
