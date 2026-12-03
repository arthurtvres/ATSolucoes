import { useEffect, useState } from "react";
import { pesquisarClientes } from "../api";

// Campo "Código do cliente" que vai filtrando enquanto você digita:
//   digitou 1  → clientes com código começando em 1 (código na frente, nome depois)
//   digitou 23 → clientes com código começando em 23
//   digitou um nome → clientes com esse nome
// Se o número digitado for um código que existe, o cliente já fica escolhido
// (o nome aparece no campo ao lado) e a lista continua aberta.
export default function BuscaCliente({ id, onEscolher, jaUsados }) {
  const [termo, setTermo] = useState("");
  const [sugestoes, setSugestoes] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [aberta, setAberta] = useState(false);

  const texto = termo.trim();
  const ehCodigo = /^\d+$/.test(texto);
  const podeBuscar = texto.length >= (ehCodigo ? 1 : 2);

  // Pesquisa 250 ms depois que a pessoa para de digitar.
  useEffect(() => {
    if (!aberta || !podeBuscar) return undefined;
    let ativo = true;
    const espera = setTimeout(() => {
      setBuscando(true);
      pesquisarClientes(texto)
        .then((lista) => {
          if (!ativo) return;
          setSugestoes(lista);
          const exato = ehCodigo && lista.find((c) => c.codigo === Number(texto));
          onEscolher(exato && !jaUsados.has(exato.cliente_id) ? exato : null);
        })
        .catch(() => ativo && setSugestoes([]))
        .finally(() => ativo && setBuscando(false));
    }, 250);
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [texto, ehCodigo, podeBuscar, aberta, jaUsados, onEscolher]);

  function digitar(valor) {
    setTermo(valor);
    setAberta(true);
    onEscolher(null);
    if (valor.trim() === "") setSugestoes([]);
  }

  function escolher(cliente) {
    onEscolher(cliente);
    setTermo(String(cliente.codigo)); // o campo mostra só o código; o nome vai no campo ao lado
    setAberta(false);
  }

  const mostrarLista = aberta && podeBuscar;

  return (
    <div className="busca-cliente">
      <input
        id={id}
        type="text"
        placeholder="Ex.: 00125"
        title="Digite o código (ou parte do nome) do cliente"
        value={termo}
        onChange={(e) => digitar(e.target.value)}
        onFocus={() => termo && setAberta(true)}
        onBlur={() => setAberta(false)}
        onKeyDown={(e) => e.key === "Escape" && setAberta(false)}
        aria-autocomplete="list"
        aria-expanded={mostrarLista}
      />
      {mostrarLista && (
        <ul className="sugestoes" role="listbox">
          {buscando && sugestoes.length === 0 && <li className="sugestao-vazia">Buscando...</li>}
          {!buscando && sugestoes.length === 0 && (
            <li className="sugestao-vazia">Nenhum cliente encontrado.</li>
          )}
          {sugestoes.map((c) => {
            const usado = jaUsados.has(c.cliente_id);
            return (
              <li key={c.cliente_id} role="option" aria-selected={false}>
                <button
                  type="button"
                  disabled={usado}
                  // mousedown em vez de click: escolhe antes de o campo perder o foco
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (!usado) escolher(c);
                  }}
                >
                  <span className="cod">{c.codigo}</span>
                  <span className="sugestao-nome">
                    {c.nome}
                    {c.nome_fantasia && c.nome_fantasia.trim() !== c.nome.trim() && (
                      <small> · {c.nome_fantasia}</small>
                    )}
                  </span>
                  {usado && <small className="sugestao-usado">já isento</small>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
