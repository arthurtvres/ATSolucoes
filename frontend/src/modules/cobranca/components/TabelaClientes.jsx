import { Fragment, useState } from "react";
import Icone from "../../../shared/components/Icone";
import { moeda, plural } from "../../../shared/lib/formatar";
import BotaoEnviar from "./BotaoEnviar";
import ColunaOrdenavel from "./ColunaOrdenavel";
import { BolinhaEntrega } from "./StatusEntrega";
import Contato from "./Contato";
import DetalheTitulos from "./DetalheTitulos";
import MenuLinha from "./MenuLinha";

// Visão principal: uma linha por cliente. Clicar na linha mostra os títulos dele.
// situacaoDe(clienteId) → { texto: "Cobrado há 3 dias", canal, entrega, liberado: {email, whatsapp} }
export default function TabelaClientes({ grupos, empresaId, ordem, onOrdenar, onEnviar, situacaoDe }) {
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
            <ColunaOrdenavel campo="codigo" ordem={ordem} onOrdenar={onOrdenar}>
              Cód.
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="nome" ordem={ordem} onOrdenar={onOrdenar}>
              Cliente
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="total" ordem={ordem} onOrdenar={onOrdenar} className="num">
              Total em atraso
            </ColunaOrdenavel>
            <th>Última cobrança</th>
            <ColunaOrdenavel campo="qtd" ordem={ordem} onOrdenar={onOrdenar}>
              Qtd. títulos
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="media" ordem={ordem} onOrdenar={onOrdenar}>
              Média de atraso
            </ColunaOrdenavel>
            <th>Contato</th>
            <th></th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {grupos.map((g) => {
            const aberto = abertos.has(g.chave);
            const cobranca = situacaoDe(g.chave);
            return (
              <Fragment key={g.chave}>
                <tr className={aberto ? "linha aberta" : "linha"} onClick={() => alternar(g.chave)}>
                  <td className="col-seta">
                    <button className="icone-botao seta" aria-expanded={aberto} aria-label="Ver títulos">
                      <Icone nome="chevronRight" tamanho={16} />
                    </button>
                  </td>
                  <td className="cod">{g.codigo}</td>
                  <td className="nome">{g.nome}</td>
                  <td className="num forte">{moeda(g.total)}</td>
                  <td className="ultima-cobranca">
                    <BolinhaEntrega entrega={cobranca.entrega} detalhe={cobranca.detalheEntrega}>
                      {cobranca.canal && (
                        <Icone nome={cobranca.canal === "whatsapp" ? "whatsapp" : "mail"} tamanho={13} />
                      )}
                      {cobranca.texto}
                    </BolinhaEntrega>
                  </td>
                  <td>{plural(g.titulos.length, "título", "títulos")}</td>
                  <td>{plural(g.media, "dia", "dias")}</td>
                  <td>
                    <Contato email={g.email} whatsapp={g.whatsapp} />
                  </td>
                  <td>
                    <BotaoEnviar
                      email={g.email}
                      whatsapp={g.whatsapp}
                      liberado={cobranca.liberado}
                      onClick={() => onEnviar(g.chave)}
                    />
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <MenuLinha
                      clienteId={g.chave}
                      empresaId={empresaId}
                      email={g.email}
                      whatsapp={g.whatsapp}
                    />
                  </td>
                </tr>
                {aberto && (
                  <tr className="detalhe">
                    <td colSpan={10}>
                      <DetalheTitulos titulos={g.titulos} clienteId={g.chave} empresaId={empresaId} />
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
