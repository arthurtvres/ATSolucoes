import { Fragment, useState } from "react";
import Icone from "../../../shared/components/Icone";
import { moeda, plural } from "../../../shared/lib/formatar";
import BotaoEnviar from "./BotaoEnviar";
import ColunaOrdenavel from "./ColunaOrdenavel";
import Contato from "./Contato";
import DetalheTitulos from "./DetalheTitulos";
import MenuLinha from "./MenuLinha";

// Visão principal: uma linha por cliente. Clicar na linha mostra os títulos dele.
export default function TabelaClientes({ grupos, empresaId, ordem, onOrdenar }) {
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
                  <td>{plural(g.titulos.length, "título", "títulos")}</td>
                  <td>{g.media} dias</td>
                  <td>
                    <Contato email={g.email} whatsapp={g.whatsapp} />
                  </td>
                  <td>
                    <BotaoEnviar semContato={!g.email && !g.whatsapp} />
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
                    <td colSpan={9}>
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
