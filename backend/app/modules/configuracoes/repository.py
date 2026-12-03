from contextlib import closing

from app.core.banco_local import conectar_local


def _conectar():
    conexao = conectar_local()
    conexao.execute(
        "CREATE TABLE IF NOT EXISTS configuracao "
        "(chave TEXT PRIMARY KEY, valor TEXT NOT NULL)"
    )
    conexao.execute(
        """CREATE TABLE IF NOT EXISTS cliente_bloqueado (
            cliente_id INTEGER PRIMARY KEY,  -- id interno (i_cdparceiro)
            codigo     INTEGER NOT NULL,     -- código do cliente no ERP (i_cdcliente)
            nome       TEXT,
            motivo     TEXT,
            data_hora  TEXT NOT NULL         -- quando foi bloqueado
        )"""
    )
    return conexao


# ---------- valores simples (chave e valor) ----------
def ler(chave, padrao):
    with closing(_conectar()) as conexao:
        linha = conexao.execute(
            "SELECT valor FROM configuracao WHERE chave = ?", (chave,)
        ).fetchone()
        return linha["valor"] if linha else padrao


def gravar(chave, valor):
    with closing(_conectar()) as conexao:
        with conexao:
            conexao.execute(
                "INSERT INTO configuracao (chave, valor) VALUES (?, ?) "
                "ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor",
                (chave, str(valor)),
            )


# ---------- clientes que não recebem cobrança ----------
def listar_bloqueados():
    with closing(_conectar()) as conexao:
        linhas = conexao.execute("SELECT * FROM cliente_bloqueado ORDER BY nome").fetchall()
    return [dict(linha) for linha in linhas]


def ids_bloqueados() -> set[int]:
    with closing(_conectar()) as conexao:
        return {linha["cliente_id"] for linha in conexao.execute("SELECT cliente_id FROM cliente_bloqueado")}


def bloquear(cliente_id: int, codigo: int, nome: str, motivo: str, data_hora: str):
    with closing(_conectar()) as conexao:
        with conexao:
            conexao.execute(
                "INSERT INTO cliente_bloqueado (cliente_id, codigo, nome, motivo, data_hora) "
                "VALUES (?, ?, ?, ?, ?) "
                "ON CONFLICT(cliente_id) DO UPDATE SET motivo = excluded.motivo",
                (cliente_id, codigo, nome, motivo, data_hora),
            )


def desbloquear(cliente_id: int):
    with closing(_conectar()) as conexao:
        with conexao:
            conexao.execute("DELETE FROM cliente_bloqueado WHERE cliente_id = ?", (cliente_id,))
