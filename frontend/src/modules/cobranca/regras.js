// Regras e cálculos da tela de cobrança. Nada aqui desenha tela.

const media = (numeros) => Math.round(numeros.reduce((s, n) => s + n, 0) / numeros.length);

// Agrupa a lista por cliente ou por data de vencimento.
// modo "nenhum" devolve null (a tela mostra a lista simples).
export function agrupar(titulos, modo) {
  if (modo === "nenhum") return null;

  const mapa = new Map();
  for (const titulo of titulos) {
    const chave = modo === "cliente" ? titulo.cliente_id : titulo.vencimento;
    if (!mapa.has(chave)) mapa.set(chave, { chave, titulos: [] });
    mapa.get(chave).titulos.push(titulo);
  }

  const grupos = [...mapa.values()].map((grupo) => ({
    ...grupo,
    nome: grupo.titulos[0].cliente,
    codigo: grupo.titulos[0].codigo_cliente,
    vencimento: grupo.titulos[0].vencimento,
    total: grupo.titulos.reduce((soma, t) => soma + t.valor, 0),
    media: media(grupo.titulos.map((t) => t.dias_atraso)),
    clientes: new Set(grupo.titulos.map((t) => t.cliente_id)).size,
    email: grupo.titulos.find((t) => t.email)?.email ?? null,
    whatsapp: grupo.titulos.find((t) => t.whatsapp)?.whatsapp ?? null,
  }));

  if (modo === "cliente") grupos.sort((a, b) => b.total - a.total);
  else grupos.sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  return grupos;
}

// ---------- ordenação das colunas ----------
// Para cada visão: o nome da coluna e como pegar o valor dela em cada linha.
export const CAMPOS_ORDENACAO = {
  cliente: {
    codigo: (g) => g.codigo,
    nome: (g) => g.nome,
    total: (g) => g.total,
    qtd: (g) => g.titulos.length,
    media: (g) => g.media,
  },
  data: {
    vencimento: (g) => g.vencimento,
    clientes: (g) => g.clientes,
    total: (g) => g.total,
    qtd: (g) => g.titulos.length,
    media: (g) => g.media,
  },
  nenhum: {
    codigo: (t) => t.codigo_cliente,
    cliente: (t) => t.cliente,
    documento: (t) => t.documento ?? "",
    tipo: (t) => t.tipo,
    vencimento: (t) => t.vencimento,
    valor: (t) => t.valor,
    dias: (t) => t.dias_atraso,
  },
};

// Como cada visão começa ordenada.
export const ORDEM_INICIAL = {
  cliente: { campo: "total", direcao: "desc" },
  data: { campo: "vencimento", direcao: "asc" },
  nenhum: { campo: "dias", direcao: "desc" },
};

// Colunas de texto começam de A a Z; as de número e data, do maior para o menor.
const COMECA_EM_ORDEM_ALFABETICA = new Set(["nome", "cliente", "documento", "tipo"]);

// Clicar na coluna ativa inverte a direção; clicar em outra começa a ordenar por ela.
export function proximaOrdem(ordemAtual, campo) {
  if (ordemAtual.campo === campo) {
    return { campo, direcao: ordemAtual.direcao === "asc" ? "desc" : "asc" };
  }
  return { campo, direcao: COMECA_EM_ORDEM_ALFABETICA.has(campo) ? "asc" : "desc" };
}

export function ordenar(itens, pegarValor, direcao) {
  const sinal = direcao === "asc" ? 1 : -1;
  return [...itens].sort((a, b) => {
    const x = pegarValor(a);
    const y = pegarValor(b);
    const diferenca = typeof x === "string" ? x.localeCompare(y, "pt-BR") : x - y;
    return diferenca * sinal;
  });
}

// Última cobrança de um cliente: o texto da coluna e até quando o envio fica travado.
// ultimoIso: "2026-12-03T16:54:22" (ou nada, se nunca foi cobrado). intervalo: dias entre cobranças.
export function situacaoCobranca(ultimoIso, intervalo) {
  if (!ultimoIso) return { texto: "Nunca cobrado", liberadoEm: null };

  const dia = new Date(ultimoIso);
  dia.setHours(0, 0, 0, 0);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dias = Math.round((hoje - dia) / 86400000);

  const texto = dias <= 0 ? "Cobrado hoje" : dias === 1 ? "Cobrado ontem" : `Cobrado há ${dias} dias`;

  let liberadoEm = null;
  if (intervalo > 0 && dias < intervalo) {
    const liberado = new Date(dia);
    liberado.setDate(liberado.getDate() + intervalo);
    liberadoEm = liberado.toLocaleDateString("pt-BR");
  }
  return { texto, liberadoEm };
}

// Data limite de vencimento: hoje menos X dias, no formato dd/mm/aaaa.
export function dataLimite(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toLocaleDateString("pt-BR");
}
