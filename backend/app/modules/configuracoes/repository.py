"""Configurações e clientes bloqueados, no banco do sistema (Supabase)."""

from datetime import datetime

from app.core.banco_sistema import conectar_sistema

ESQUEMA = """
CREATE TABLE IF NOT EXISTS configuracao (
    chave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
);
ALTER TABLE configuracao ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS cliente_bloqueado (
    cliente_id INTEGER PRIMARY KEY,     -- id interno (i_cdparceiro)
    codigo     INTEGER NOT NULL,        -- código do cliente no ERP (i_cdcliente)
    nome       TEXT,
    motivo     TEXT,
    data_hora  TIMESTAMP NOT NULL       -- quando foi bloqueado
);
ALTER TABLE cliente_bloqueado ENABLE ROW LEVEL SECURITY;
"""


# ---------- valores simples (chave e valor) ----------
def ler(chave, padrao):
    with conectar_sistema() as conexao:
        linha = conexao.execute(
            "SELECT valor FROM configuracao WHERE chave = %s", (chave,)
        ).fetchone()
    return linha["valor"] if linha else padrao


def gravar(chave, valor):
    with conectar_sistema() as conexao:
        conexao.execute(
            "INSERT INTO configuracao (chave, valor) VALUES (%s, %s) "
            "ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor",
            (chave, str(valor)),
        )


# ---------- clientes que não recebem cobrança ----------
def listar_bloqueados():
    with conectar_sistema() as conexao:
        return conexao.execute("SELECT * FROM cliente_bloqueado ORDER BY nome").fetchall()


def ids_bloqueados() -> set[int]:
    with conectar_sistema() as conexao:
        linhas = conexao.execute("SELECT cliente_id FROM cliente_bloqueado").fetchall()
    return {linha["cliente_id"] for linha in linhas}


def bloquear(cliente_id: int, codigo: int, nome: str, motivo: str, data_hora: datetime):
    with conectar_sistema() as conexao:
        conexao.execute(
            "INSERT INTO cliente_bloqueado (cliente_id, codigo, nome, motivo, data_hora) "
            "VALUES (%s, %s, %s, %s, %s) "
            "ON CONFLICT (cliente_id) DO UPDATE SET motivo = excluded.motivo",
            (cliente_id, codigo, nome, motivo, data_hora),
        )


def desbloquear(cliente_id: int):
    with conectar_sistema() as conexao:
        conexao.execute("DELETE FROM cliente_bloqueado WHERE cliente_id = %s", (cliente_id,))
