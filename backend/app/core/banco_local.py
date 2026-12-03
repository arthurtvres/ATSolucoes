"""Banco local do sistema (SQLite, arquivo backend/data/cobranca.db).

Guarda o que é NOSSO: configurações e registro de envios. Nunca grava no banco do ERP.
Cada módulo cria as próprias tabelas aqui.
"""

import sqlite3
from pathlib import Path

CAMINHO = Path(__file__).resolve().parents[2] / "data" / "cobranca.db"


def conectar_local() -> sqlite3.Connection:
    CAMINHO.parent.mkdir(exist_ok=True)
    conexao = sqlite3.connect(CAMINHO)
    conexao.row_factory = sqlite3.Row  # linhas viram "dicionários": linha["coluna"]
    return conexao
