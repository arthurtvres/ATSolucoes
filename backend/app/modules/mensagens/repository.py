"""Registro de envios, no banco local (SQLite). Nunca no banco do ERP."""

from contextlib import closing

from app.core.banco_local import conectar_local

COLUNAS = [
    "data_hora", "canal", "cliente_id", "codigo_cliente", "cliente", "empresa_id",
    "destino", "destino_real", "modo_teste", "qtd_titulos", "total",
    "status", "erro", "id_externo", "entrega",
]

# Colunas que entraram depois que a tabela já existia (são acrescentadas sozinhas).
COLUNAS_NOVAS = {
    "entrega": "TEXT",          # 'pendente', 'entregue', 'aberto' ou 'falhou' (o Brevo é quem diz)
    "entrega_em": "TEXT",       # quando o Brevo confirmou
    "entrega_detalhe": "TEXT",  # ex.: "O endereço de e-mail não existe"
}


def _conectar():
    conexao = conectar_local()
    conexao.execute(
        """CREATE TABLE IF NOT EXISTS envio (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            data_hora      TEXT NOT NULL,   -- quando foi enviado
            canal          TEXT NOT NULL,   -- 'email' (depois: 'whatsapp')
            cliente_id     INTEGER,
            codigo_cliente INTEGER,
            cliente        TEXT,
            empresa_id     INTEGER,
            destino        TEXT,            -- para onde foi de fato
            destino_real   TEXT,            -- e-mail do cliente (no teste, para onde iria)
            modo_teste     INTEGER,         -- 1 = teste, 0 = de verdade
            qtd_titulos    INTEGER,
            total          REAL,
            status         TEXT,            -- 'enviado' ou 'erro'
            erro           TEXT,
            id_externo     TEXT             -- código do envio no Brevo
        )"""
    )
    # Quais títulos estavam em cada e-mail. É o que permite medir se foram pagos depois.
    conexao.execute(
        """CREATE TABLE IF NOT EXISTS envio_titulo (
            envio_id   INTEGER NOT NULL REFERENCES envio(id),
            titulo     INTEGER NOT NULL,   -- i_cdtitulo no ERP
            valor      REAL,
            vencimento TEXT,
            PRIMARY KEY (envio_id, titulo)
        )"""
    )
    # atualiza tabelas antigas sem apagar nada
    existentes = {linha["name"] for linha in conexao.execute("PRAGMA table_info(envio)")}
    for nome, tipo in COLUNAS_NOVAS.items():
        if nome not in existentes:
            conexao.execute(f"ALTER TABLE envio ADD COLUMN {nome} {tipo}")
    return conexao


def registrar(dados: dict, titulos=()):
    """Grava o envio (e, se veio, a lista de títulos dele). Devolve o número do envio."""
    valores = [dados.get(c) for c in COLUNAS]
    marcadores = ", ".join("?" for _ in COLUNAS)
    with closing(_conectar()) as conexao:
        with conexao:
            cursor = conexao.execute(
                f"INSERT INTO envio ({', '.join(COLUNAS)}) VALUES ({marcadores})", valores
            )
            envio_id = cursor.lastrowid
            conexao.executemany(
                "INSERT INTO envio_titulo (envio_id, titulo, valor, vencimento) VALUES (?, ?, ?, ?)",
                [(envio_id, t["titulo"], float(t["valor"]), str(t["vencimento"])) for t in titulos],
            )
    return envio_id


def ultimos_envios(modo_teste: bool) -> dict:
    """{cliente_id: {data_hora, entrega, detalhe}} da última cobrança enviada a cada cliente,
    só do modo pedido (teste ou real)."""
    with closing(_conectar()) as conexao:
        linhas = conexao.execute(
            """SELECT e.cliente_id, e.data_hora,
                      COALESCE(e.entrega, 'pendente') AS entrega, e.entrega_detalhe AS detalhe
               FROM envio e
               JOIN (SELECT cliente_id, MAX(id) AS id FROM envio
                     WHERE status = 'enviado' AND modo_teste = ?
                     GROUP BY cliente_id) ultimo ON ultimo.id = e.id""",
            (1 if modo_teste else 0,),
        ).fetchall()
    return {
        linha["cliente_id"]: {
            "data_hora": linha["data_hora"],
            "entrega": linha["entrega"],
            "detalhe": linha["detalhe"],
        }
        for linha in linhas
    }


def aguardando_confirmacao(desde: str, limite: int = 50):
    """Envios que saíram mas o Brevo ainda não confirmou a entrega (só os recentes)."""
    with closing(_conectar()) as conexao:
        linhas = conexao.execute(
            """SELECT id, id_externo FROM envio
               WHERE status = 'enviado' AND id_externo IS NOT NULL
                 AND COALESCE(entrega, 'pendente') = 'pendente'
                 AND data_hora >= ?
               ORDER BY id DESC LIMIT ?""",
            (desde, limite),
        ).fetchall()
    return [dict(linha) for linha in linhas]


def gravar_entrega(envio_id: int, entrega: str, quando: str | None, detalhe: str | None):
    with closing(_conectar()) as conexao:
        with conexao:
            conexao.execute(
                "UPDATE envio SET entrega = ?, entrega_em = ?, entrega_detalhe = ? WHERE id = ?",
                (entrega, quando, detalhe, envio_id),
            )


def titulos_cobrados_de_verdade(cliente_id: int | None = None):
    """Cada título que foi num e-mail REAL (fora do modo teste), com a data de cada envio.
    Com cliente_id, só os daquele cliente."""
    with closing(_conectar()) as conexao:
        linhas = conexao.execute(
            """SELECT et.titulo, et.valor, e.id AS envio_id, e.data_hora,
                      e.cliente_id, e.codigo_cliente, e.cliente
               FROM envio_titulo et
               JOIN envio e ON e.id = et.envio_id
               WHERE e.status = 'enviado' AND e.modo_teste = 0
                 AND (? IS NULL OR e.cliente_id = ?)
               ORDER BY e.data_hora""",
            (cliente_id, cliente_id),
        ).fetchall()
    return [dict(linha) for linha in linhas]


def contar_envios_reais(cliente_id: int | None = None) -> int:
    with closing(_conectar()) as conexao:
        return conexao.execute(
            "SELECT COUNT(*) AS n FROM envio WHERE status = 'enviado' AND modo_teste = 0 "
            "AND (? IS NULL OR cliente_id = ?)",
            (cliente_id, cliente_id),
        ).fetchone()["n"]


def buscar_envios(
    pagina: int = 1,
    por_pagina: int = 20,
    data_inicio: str | None = None,   # "2026-12-01"
    data_fim: str | None = None,      # "2026-12-31"
    cliente_id: int | None = None,
    status: str | None = None,        # "enviado" ou "erro"
    modo: str | None = None,          # "real" ou "teste"
    busca: str | None = None,         # nome/código do cliente ou código do título
):
    """Histórico de envios com filtros e paginação. Devolve (itens da página, total encontrado)."""
    condicoes, valores = [], []
    if data_inicio:
        condicoes.append("substr(e.data_hora, 1, 10) >= ?")
        valores.append(data_inicio)
    if data_fim:
        condicoes.append("substr(e.data_hora, 1, 10) <= ?")
        valores.append(data_fim)
    if cliente_id:
        condicoes.append("e.cliente_id = ?")
        valores.append(cliente_id)
    if status:
        condicoes.append("e.status = ?")
        valores.append(status)
    if modo in ("real", "teste"):
        condicoes.append("e.modo_teste = ?")
        valores.append(1 if modo == "teste" else 0)
    if busca:
        termo = busca.strip()
        condicoes.append(
            "(e.cliente LIKE ? OR CAST(e.codigo_cliente AS TEXT) = ? "
            " OR EXISTS (SELECT 1 FROM envio_titulo et "
            "            WHERE et.envio_id = e.id AND CAST(et.titulo AS TEXT) = ?))"
        )
        valores += [f"%{termo}%", termo, termo]

    onde = ("WHERE " + " AND ".join(condicoes)) if condicoes else ""
    with closing(_conectar()) as conexao:
        total = conexao.execute(f"SELECT COUNT(*) AS n FROM envio e {onde}", valores).fetchone()["n"]
        linhas = conexao.execute(
            f"SELECT e.* FROM envio e {onde} ORDER BY e.id DESC LIMIT ? OFFSET ?",
            [*valores, por_pagina, (pagina - 1) * por_pagina],
        ).fetchall()
    return [dict(linha) for linha in linhas], total
