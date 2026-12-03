import { useState } from "react";
import SeletorCliente from "../SeletorCliente";
import DesempenhoCobranca from "./DesempenhoCobranca";
import HistoricoEnvios from "./HistoricoEnvios";

// Aba Métricas. Responde três perguntas:
// quanto recuperamos? quão eficiente é a cobrança? quem foi cobrado e qual o resultado?
// Escolhendo um cliente, tudo (números, gráficos e histórico) passa a mostrar só ele.
export default function MetricasCobranca() {
  const [cliente, setCliente] = useState(null); // null = todos os clientes
  const clienteId = cliente?.cliente_id ?? null;

  return (
    <>
      <section className="cartao config-card" aria-label="Escolher cliente">
        <header>
          <h2>Ver métricas de um cliente</h2>
          <p className="config-descricao">
            Mostrando agora:{" "}
            <b className="mostrando">
              {cliente ? `${cliente.codigo} · ${cliente.nome}` : "todos os clientes"}
            </b>
          </p>
        </header>
        <SeletorCliente
          onEscolher={setCliente}
          dica="Para ver só um cliente: digite o código ou o nome e clique em Buscar. Para voltar a ver todos, clique em Limpar."
        />
      </section>

      <DesempenhoCobranca clienteId={clienteId} />
      {/* key: trocar de cliente recomeça os filtros e a paginação do histórico */}
      <HistoricoEnvios key={clienteId ?? "todos"} clienteId={clienteId} />
    </>
  );
}
