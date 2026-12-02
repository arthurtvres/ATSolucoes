import Icone from "../../../shared/components/Icone";
import { data, moeda } from "../../../shared/lib/formatar";
import { urlPdfCliente } from "../api";

// Os títulos de um cliente (ou de uma data), mostrados ao abrir a linha.
// Com clienteId, aparece o botão que gera o PDF desse cliente.
export default function DetalheTitulos({ titulos, mostrarCliente, clienteId, empresaId }) {
  return (
    <div className="detalhe-conteudo">
      {clienteId && (
        <div className="detalhe-acoes">
          <a
            className="botao botao-contorno"
            href={urlPdfCliente(clienteId, empresaId)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icone nome="documento" tamanho={16} />
            Gerar PDF dos títulos
          </a>
        </div>
      )}

      <table className="detalhe-tabela">
        <thead>
          <tr>
            {mostrarCliente && <th>Cód.</th>}
            {mostrarCliente && <th>Cliente</th>}
            <th>Documento</th>
            <th>Tipo</th>
            {!mostrarCliente && <th>Vencimento</th>}
            <th className="num">Valor</th>
            <th className="num">Dias de atraso</th>
          </tr>
        </thead>
        <tbody>
          {titulos.map((t) => (
            <tr key={t.titulo}>
              {mostrarCliente && <td className="cod">{t.codigo_cliente}</td>}
              {mostrarCliente && <td>{t.cliente}</td>}
              <td>{t.documento}</td>
              <td>{t.tipo}</td>
              {!mostrarCliente && <td>{data(t.vencimento)}</td>}
              <td className="num">{moeda(t.valor)}</td>
              <td className="num">{t.dias_atraso}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
