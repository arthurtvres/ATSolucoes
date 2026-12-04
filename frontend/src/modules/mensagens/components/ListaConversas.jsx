import { useState } from "react";
import Icone from "../../../shared/components/Icone";
import { dia, hora, resumo, telefone } from "../formato";
import Avatar from "./Avatar";
import Tiques from "./Tiques";

const FILTROS = [
  { id: "todas", rotulo: "Todas" },
  { id: "nao-lidas", rotulo: "Não lidas" },
  { id: "responder", rotulo: "Para responder", dica: "A última mensagem é do cliente" },
];

function passaNoFiltro(c, filtro) {
  if (filtro === "nao-lidas") return c.nao_lidas > 0;
  if (filtro === "responder") return c.ultima.direcao === "entrada";
  return true;
}

// Coluna da esquerda: busca, filtros e a lista de conversas.
export default function ListaConversas({ conversas, selecionada, onSelecionar }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todas");

  const termo = busca.trim().toLowerCase();
  const digitos = termo.replace(/\D/g, "");
  const visiveis = conversas.filter(
    (c) =>
      passaNoFiltro(c, filtro) &&
      (!termo ||
        c.nome.toLowerCase().includes(termo) ||
        (c.codigo && String(c.codigo).startsWith(termo)) ||
        (digitos.length >= 4 && c.telefone.includes(digitos))),
  );

  return (
    <aside className="conversas-lista">
      <div className="conversas-busca">
        <Icone nome="search" tamanho={16} />
        <input
          type="search"
          placeholder="Buscar nome, código ou telefone..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="conversas-filtros" role="group" aria-label="Filtrar conversas">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            title={f.dica}
            className={f.id === filtro ? "filtro-chip ativo" : "filtro-chip"}
            onClick={() => setFiltro(f.id)}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      <ul className="conversas-itens">
        {visiveis.map((c) => {
          const m = c.ultima;
          const quando = dia(m.data_hora);
          return (
            <li key={c.telefone}>
              <button
                type="button"
                className={c.telefone === selecionada ? "conversa-item ativa" : "conversa-item"}
                onClick={() => onSelecionar(c.telefone)}
              >
                <Avatar nome={c.nome} />
                <span className="conversa-resumo">
                  <span className="conversa-linha">
                    <strong className="conversa-nome">{c.nome}</strong>
                    <span className={c.nao_lidas ? "conversa-hora nova" : "conversa-hora"}>
                      {quando === "Hoje" ? hora(m.data_hora) : quando}
                    </span>
                  </span>
                  <span className="conversa-linha">
                    <span className="conversa-previa">
                      {m.direcao === "saida" && <Tiques status={m.status} />}
                      {resumo(m) || telefone(c.telefone)}
                    </span>
                    {c.nao_lidas > 0 && <span className="conversa-contador">{c.nao_lidas}</span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {visiveis.length === 0 && (
          <li className="conversas-vazio">
            {conversas.length === 0
              ? "Nenhuma conversa ainda. Quando um cliente mandar mensagem ou receber uma cobrança pelo WhatsApp, ela aparece aqui."
              : "Nenhuma conversa encontrada."}
          </li>
        )}
      </ul>
    </aside>
  );
}
