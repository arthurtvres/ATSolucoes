import sqlite3
from contextlib import closing
from pathlib import Path

CAMINHO = Path(__file__).resolve().parents[3] / "data" / "cobranca.db"

def _conectar():
    CAMINHO.parent.mkdir(exist_ok=True)
    conexao = sqlite3.connect(CAMINHO)
    conexao.execute("CREATE TABLE IF NOT EXISTS configuracao "
        "(chave TEXT PRIMARY KEY, valor TEXT NOT NULL)"
    )
    return conexao

def ler(chave, padrao):
    with closing(_conectar()) as conexao:
        linha = conexao.execute(
            "SELECT valor FROM configuracao WHERE chave = ?", (chave,)
            ).fetchone()
        return linha[0] if linha else padrao

def gravar(chave, valor):
     with closing(_conectar()) as conexao:
        with conexao:
            conexao.execute(
                "INSERT INTO configuracao (chave, valor) VALUES (?, ?) "
                "ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor",
                (chave, str(valor)),
            )
