"""Registro de envios, no banco do sistema (Supabase). Nunca no banco do ERP."""

from datetime import datetime

from app.core.banco_sistema import conectar_sistema

COLUNAS = [
    "data_hora", "canal", "cliente_id", "codigo_cliente", "cliente", "empresa_id",
    "destino", "destino_real", "modo_teste", "qtd_titulos", "total",
    "status", "erro", "id_externo", "entrega", "usuario_id", "usuario_nome",
]

ESQUEMA = """
CREATE TABLE IF NOT EXISTS envio (
    id              SERIAL PRIMARY KEY,
    data_hora       TIMESTAMP NOT NULL,  -- quando foi enviado (horário local)
    canal           TEXT NOT NULL,       -- 'email' (depois: 'whatsapp')
    cliente_id      INTEGER,
    codigo_cliente  INTEGER,
    cliente         TEXT,
    empresa_id      INTEGER,
    destino         TEXT,                -- para onde foi de fato
    destino_real    TEXT,                -- e-mail do cliente (no teste, para onde iria)
    modo_teste      BOOLEAN NOT NULL,
    qtd_titulos     INTEGER,
    total           NUMERIC(14, 2),
    status          TEXT,                -- 'enviado' ou 'erro'
    erro            TEXT,
    id_externo      TEXT,                -- código do envio no Brevo
    entrega         TEXT,                -- 'pendente', 'entregue', 'aberto' ou 'falhou' (o Brevo diz)
    entrega_em      TIMESTAMPTZ,         -- quando o Brevo confirmou
    entrega_detalhe TEXT                 -- ex.: "O endereço de e-mail não existe"
);
CREATE INDEX IF NOT EXISTS envio_cliente_idx ON envio (cliente_id);
ALTER TABLE envio ENABLE ROW LEVEL SECURITY;
-- quem apertou "Enviar" (o nome fica guardado mesmo se o usuário for apagado depois)
ALTER TABLE envio ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuario(id);
ALTER TABLE envio ADD COLUMN IF NOT EXISTS usuario_nome TEXT;

-- Quais títulos estavam em cada e-mail. É o que permite medir se foram pagos depois.
CREATE TABLE IF NOT EXISTS envio_titulo (
    envio_id   INTEGER NOT NULL REFERENCES envio(id) ON DELETE CASCADE,
    titulo     INTEGER NOT NULL,         -- i_cdtitulo no ERP
    valor      NUMERIC(14, 2),
    vencimento DATE,
    PRIMARY KEY (envio_id, titulo)
);
ALTER TABLE envio_titulo ENABLE ROW LEVEL SECURITY;
"""


def registrar(dados: dict, titulos=()):
    """Grava o envio (e, se veio, a lista de títulos dele). Devolve o número do envio."""
    valores = [dados.get(c) for c in COLUNAS]
    marcadores = ", ".join("%s" for _ in COLUNAS)
    with conectar_sistema() as conexao:  # tudo junto: ou grava envio + títulos, ou nada
        envio_id = conexao.execute(
            f"INSERT INTO envio ({', '.join(COLUNAS)}) VALUES ({marcadores}) RETURNING id", valores
        ).fetchone()["id"]
        with conexao.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO envio_titulo (envio_id, titulo, valor, vencimento) VALUES (%s, %s, %s, %s)",
                [(envio_id, t["titulo"], t["valor"], t["vencimento"]) for t in titulos],
            )
    return envio_id


def ultimos_envios(modo_teste: bool, canal: str = "email") -> dict:
    """{cliente_id: {data_hora, entrega, detalhe}} da última cobrança enviada a cada cliente,
    só do canal (email/whatsapp) e do modo pedido (teste ou real)."""
    with conectar_sistema() as conexao:
        linhas = conexao.execute(
            """SELECT DISTINCT ON (cliente_id) cliente_id, data_hora,
                      COALESCE(entrega, 'pendente') AS entrega, entrega_detalhe AS detalhe
               FROM envio
               WHERE status = 'enviado' AND modo_teste = %s AND canal = %s
               ORDER BY cliente_id, id DESC""",
            (modo_teste, canal),
        ).fetchall()
    return {
        linha["cliente_id"]: {
            "data_hora": linha["data_hora"],
            "entrega": linha["entrega"],
            "detalhe": linha["detalhe"],
        }
        for linha in linhas
    }


def aguardando_confirmacao(desde: datetime, limite: int = 50):
    """E-mails que saíram mas o Brevo ainda não confirmou a entrega (só os recentes).
    (O WhatsApp não precisa: a Meta avisa sozinha pelo webhook.)"""
    with conectar_sistema() as conexao:
        return conexao.execute(
            """SELECT id, id_externo FROM envio
               WHERE status = 'enviado' AND id_externo IS NOT NULL AND canal = 'email'
                 AND COALESCE(entrega, 'pendente') = 'pendente'
                 AND data_hora >= %s
               ORDER BY id DESC LIMIT %s""",
            (desde, limite),
        ).fetchall()


def gravar_entrega(envio_id: int, entrega: str, quando: str | None, detalhe: str | None):
    with conectar_sistema() as conexao:
        conexao.execute(
            "UPDATE envio SET entrega = %s, entrega_em = %s, entrega_detalhe = %s WHERE id = %s",
            (entrega, quando, detalhe, envio_id),
        )


def gravar_entrega_por_id_externo(id_externo: str, entrega: str, quando, detalhe: str | None):
    """Atualiza a bolinha pelo código do envio (usado pelo aviso do WhatsApp).
    Só avança: pendente -> entregue -> aberto. 'falhou' sempre vale."""
    with conectar_sistema() as conexao:
        conexao.execute(
            """UPDATE envio SET entrega = %(entrega)s, entrega_em = %(quando)s, entrega_detalhe = %(detalhe)s
               WHERE id_externo = %(id)s
                 AND (%(entrega)s = 'falhou'
                      OR (CASE COALESCE(entrega, 'pendente')
                            WHEN 'pendente' THEN 0 WHEN 'entregue' THEN 1 WHEN 'aberto' THEN 2 ELSE 3 END)
                         < (CASE %(entrega)s WHEN 'entregue' THEN 1 WHEN 'aberto' THEN 2 ELSE 0 END))""",
            {"entrega": entrega, "quando": quando, "detalhe": detalhe, "id": id_externo},
        )


def titulos_cobrados_de_verdade(cliente_id: int | None = None):
    """Cada título que foi num e-mail REAL (fora do modo teste), com a data de cada envio.
    Com cliente_id, só os daquele cliente."""
    with conectar_sistema() as conexao:
        return conexao.execute(
            """SELECT et.titulo, et.valor, e.id AS envio_id, e.data_hora,
                      e.cliente_id, e.codigo_cliente, e.cliente
               FROM envio_titulo et
               JOIN envio e ON e.id = et.envio_id
               WHERE e.status = 'enviado' AND NOT e.modo_teste
                 AND (%(cliente)s::int IS NULL OR e.cliente_id = %(cliente)s)
               ORDER BY e.data_hora""",
            {"cliente": cliente_id},
        ).fetchall()


def contar_envios_reais(cliente_id: int | None = None) -> int:
    with conectar_sistema() as conexao:
        return conexao.execute(
            "SELECT COUNT(*) AS n FROM envio WHERE status = 'enviado' AND NOT modo_teste "
            "AND (%(cliente)s::int IS NULL OR cliente_id = %(cliente)s)",
            {"cliente": cliente_id},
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
        condicoes.append("e.data_hora::date >= %s")
        valores.append(data_inicio)
    if data_fim:
        condicoes.append("e.data_hora::date <= %s")
        valores.append(data_fim)
    if cliente_id:
        condicoes.append("e.cliente_id = %s")
        valores.append(cliente_id)
    if status:
        condicoes.append("e.status = %s")
        valores.append(status)
    if modo in ("real", "teste"):
        condicoes.append("e.modo_teste = %s")
        valores.append(modo == "teste")
    if busca:
        termo = busca.strip()
        condicoes.append(
            "(e.cliente ILIKE %s OR e.codigo_cliente::text = %s "
            " OR EXISTS (SELECT 1 FROM envio_titulo et "
            "            WHERE et.envio_id = e.id AND et.titulo::text = %s))"
        )
        valores += [f"%{termo}%", termo, termo]

    onde = ("WHERE " + " AND ".join(condicoes)) if condicoes else ""
    with conectar_sistema() as conexao:
        total = conexao.execute(f"SELECT COUNT(*) AS n FROM envio e {onde}", valores).fetchone()["n"]
        linhas = conexao.execute(
            f"SELECT e.* FROM envio e {onde} ORDER BY e.id DESC LIMIT %s OFFSET %s",
            [*valores, por_pagina, (pagina - 1) * por_pagina],
        ).fetchall()
    return linhas, total
