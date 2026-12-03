import { useCallback, useEffect, useState } from "react";
import Icone from "../../../shared/components/Icone";
import { pesquisarClientes } from "../api";

const NENHUM = new Set();
const DICA_PADRAO =
  "Digite o código ou parte do nome e clique em Buscar. Depois, clique no cliente certo na lista.";

// Escolher um cliente de um jeito simples:
//   campo "Código" e campo "Nome" (os dois aceitam digitar), botão Buscar e a lista para clicar.
// Digitando, a lista também aparece sozinha. Código digitado inteiro já escolhe o cliente.
// jaUsados: clientes que não podem ser escolhidos (ex.: já isentos).
export default function SeletorCliente({ onEscolher, jaUsados = NENHUM, rotuloUsado = "já usado", dica = DICA_PADRAO }) {
  const [codigo, setCodigo] = useState("");
  const [nome, setNome] = useState("");
  const [lista, setLista] = useState([]);
  const [aberta, setAberta] = useState(false); // a lista de resultados está aparecendo?
  const [buscando, setBuscando] = useState(false);
  const [escolhido, setEscolhido] = useState(null);

  // O que vai ser pesquisado: o código (se tiver) ou o nome.
  const termo = codigo.trim() || nome.trim();
  const podeBuscar = codigo.trim() ? true : nome.trim().length >= 2;

  const escolher = useCallback(
    (cliente) => {
      setEscolhido(cliente);
      onEscolher(cliente);
      setCodigo(String(cliente.codigo));
      setNome(cliente.nome);
      setAberta(false);
    },
    [onEscolher],
  );

  const pesquisar = useCallback(
    async (texto) => {
      setBuscando(true);
      setAberta(true);
      try {
        const encontrados = await pesquisarClientes(texto);
        setLista(encontrados);
        const exato = /^\d+$/.test(texto) && encontrados.find((c) => c.codigo === Number(texto));
        if (exato && !jaUsados.has(exato.cliente_id)) escolher(exato);
      } catch {
        setLista([]);
      } finally {
        setBuscando(false);
      }
    },
    [jaUsados, escolher],
  );

  // Pesquisa sozinha 400 ms depois que a pessoa para de digitar.
  useEffect(() => {
    if (!aberta || escolhido || !podeBuscar) return undefined;
    const espera = setTimeout(() => pesquisar(termo), 400);
    return () => clearTimeout(espera);
  }, [termo, aberta, escolhido, podeBuscar, pesquisar]);

  function desfazerEscolha() {
    if (escolhido) {
      setEscolhido(null);
      onEscolher(null);
    }
  }

  function digitarCodigo(valor) {
    setCodigo(valor.replace(/\D/g, "")); // só números
    setNome("");
    desfazerEscolha();
    setAberta(true);
  }

  function digitarNome(valor) {
    setNome(valor);
    setCodigo("");
    desfazerEscolha();
    setAberta(true);
  }

  function limpar() {
    setCodigo("");
    setNome("");
    setLista([]);
    setAberta(false);
    desfazerEscolha();
  }

  return (
    <div className="seletor-cliente">
      <div className="seletor-campos">
        <label className="campo-mini campo-mini-codigo">
          <span>Código</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Ex.: 28434"
            value={codigo}
            onChange={(e) => digitarCodigo(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), podeBuscar && pesquisar(termo))}
          />
        </label>
        <label className="campo-mini campo-mini-nome">
          <span>Nome do cliente</span>
          <input
            type="text"
            placeholder="Ex.: Transporte Ribeiro"
            value={nome}
            onChange={(e) => digitarNome(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), podeBuscar && pesquisar(termo))}
          />
        </label>
        <button
          type="button"
          className="botao botao-primario"
          disabled={!podeBuscar || buscando}
          onClick={() => pesquisar(termo)}
        >
          <Icone nome="search" tamanho={16} />
          {buscando ? "Buscando..." : "Buscar"}
        </button>
        {(codigo || nome) && (
          <button type="button" className="botao" onClick={limpar}>
            Limpar
          </button>
        )}
      </div>

      <p className="seletor-dica">{dica}</p>

      {escolhido && (
        <p className="seletor-escolhido">
          ✓ Cliente escolhido: <b>{escolhido.codigo} · {escolhido.nome}</b>
        </p>
      )}

      {aberta && !escolhido && podeBuscar && (
        <ul className="sugestoes lista-resultados" role="listbox" aria-label="Clientes encontrados">
          {buscando && lista.length === 0 && <li className="sugestao-vazia">Buscando...</li>}
          {!buscando && lista.length === 0 && (
            <li className="sugestao-vazia">Nenhum cliente encontrado. Confira o código ou o nome.</li>
          )}
          {lista.map((c) => {
            const usado = jaUsados.has(c.cliente_id);
            return (
              <li key={c.cliente_id} role="option" aria-selected={false}>
                <button type="button" disabled={usado} onClick={() => escolher(c)}>
                  <span className="cod">{c.codigo}</span>
                  <span className="sugestao-nome">
                    {c.nome}
                    {c.nome_fantasia && c.nome_fantasia.trim() !== c.nome.trim() && (
                      <small> · {c.nome_fantasia}</small>
                    )}
                  </span>
                  {usado && <small className="sugestao-usado">{rotuloUsado}</small>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
