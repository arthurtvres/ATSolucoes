import { data, moeda } from "../../../shared/lib/formatar";
import BotaoEnviar from "./BotaoEnviar";
import ColunaOrdenavel from "./ColunaOrdenavel";
import Contato from "./Contato";
import MenuLinha from "./MenuLinha";

// Visão sem agrupar: um título por linha.
export default function TabelaTitulos({ titulos, empresaId, ordem, onOrdenar, onEnviar, situacaoDe }) {
  return (
    <div className="tabela-rolagem">
      <table className="tabela">
        <thead>
          <tr>
            <ColunaOrdenavel campo="codigo" ordem={ordem} onOrdenar={onOrdenar}>
              Cód.
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="cliente" ordem={ordem} onOrdenar={onOrdenar}>
              Cliente
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="documento" ordem={ordem} onOrdenar={onOrdenar}>
              Documento
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="tipo" ordem={ordem} onOrdenar={onOrdenar}>
              Tipo
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="vencimento" ordem={ordem} onOrdenar={onOrdenar}>
              Vencimento
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="valor" ordem={ordem} onOrdenar={onOrdenar} className="num">
              Valor
            </ColunaOrdenavel>
            <ColunaOrdenavel campo="dias" ordem={ordem} onOrdenar={onOrdenar} className="num">
              Dias
            </ColunaOrdenavel>
            <th>Contato</th>
            <th></th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {titulos.map((t) => (
            <tr key={t.titulo} className="linha simples">
              <td className="cod">{t.codigo_cliente}</td>
              <td className="nome">{t.cliente}</td>
              <td>{t.documento}</td>
              <td>{t.tipo}</td>
              <td>{data(t.vencimento)}</td>
              <td className="num forte">{moeda(t.valor)}</td>
              <td className="num">{t.dias_atraso}</td>
              <td>
                <Contato email={t.email} whatsapp={t.whatsapp} />
              </td>
              <td>
                <BotaoEnviar
                  email={t.email}
                  whatsapp={t.whatsapp}
                  liberado={situacaoDe(t.cliente_id).liberado}
                  onClick={() => onEnviar(t.cliente_id)}
                />
              </td>
              <td>
                <MenuLinha
                  clienteId={t.cliente_id}
                  empresaId={empresaId}
                  email={t.email}
                  whatsapp={t.whatsapp}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
