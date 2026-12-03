"""Registro de envios, no banco local (SQLite). Nunca no banco do ERP."""

from contextlib import closing

from app.core.banco_local import conectar_local

COLUNAS = [
    "data_hora", "canal", "cliente_id", "codigo_cliente", "cliente", "empresa_id",
    "destino", "destino_real", "modo_teste", "qtd_titulos", "total",
    "status", "erro", "id_externo",
]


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


def listar(limite: int = 50):
    with closing(_conectar()) as conexao:
        linhas = conexao.execute(
            "SELECT * FROM envio ORDER BY id DESC LIMIT ?", (limite,)
        ).fetchall()
    return [dict(linha) for linha in linhas]


def ultimos_envios(modo_teste: bool) -> dict:
    """{cliente_id: data e hora da última cobrança enviada}, só do modo pedido (teste ou real)."""
    with closing(_conectar()) as conexao:
        linhas = conexao.execute(
            "SELECT cliente_id, MAX(data_hora) AS data_hora FROM envio "
            "WHERE status = 'enviado' AND modo_teste = ? GROUP BY cliente_id",
            (1 if modo_teste else 0,),
        ).fetchall()
    return {linha["cliente_id"]: linha["data_hora"] for linha in linhas}


def titulos_cobrados_de_verdade():
    """Cada título que foi num e-mail REAL (fora do modo teste), com a data de cada envio."""
    with closing(_conectar()) as conexao:
        linhas = conexao.execute(
            """SELECT et.titulo, et.valor, e.id AS envio_id, e.data_hora,
                      e.cliente_id, e.codigo_cliente, e.cliente
               FROM envio_titulo et
               JOIN envio e ON e.id = et.envio_id
               WHERE e.status = 'enviado' AND e.modo_teste = 0
               ORDER BY e.data_hora"""
        ).fetchall()
    return [dict(linha) for linha in linhas]


def contar_envios_reais() -> int:
    with closing(_conectar()) as conexao:
        return conexao.execute(
            "SELECT COUNT(*) AS n FROM envio WHERE status = 'enviado' AND modo_teste = 0"
        ).fetchone()["n"]
