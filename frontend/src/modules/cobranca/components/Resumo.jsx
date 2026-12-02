import Icone from "../../../shared/components/Icone";
import { moeda } from "../../../shared/lib/formatar";

function Indicador({ icone, rotulo, valor }) {
  return (
    <div className="cartao indicador">
      <span className="indicador-icone">
        <Icone nome={icone} tamanho={22} />
      </span>
      <div className="indicador-texto">
        <span>{rotulo}</span>
        <strong>{valor}</strong>
      </div>
    </div>
  );
}

export default function Resumo({ titulos }) {
  const total = titulos.reduce((soma, t) => soma + t.valor, 0);
  const clientes = new Set(titulos.map((t) => t.cliente_id)).size;

  return (
    <section className="resumo">
      <Indicador icone="documento" rotulo="Títulos" valor={titulos.length.toLocaleString("pt-BR")} />
      <Indicador icone="users" rotulo="Clientes" valor={clientes.toLocaleString("pt-BR")} />
      <Indicador icone="dinheiro" rotulo="Total em atraso" valor={moeda(total)} />
    </section>
  );
}
