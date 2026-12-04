"""Copia os dados do antigo SQLite (data/cobranca.db) para o banco do sistema (Supabase).

Rodar UMA vez:  python -m app.scripts.migrar_sqlite
Pode rodar de novo sem duplicar: o que já foi copiado é pulado.
"""

import sqlite3
from datetime import datetime
from pathlib import Path

from app.core.banco_sistema import conectar_sistema, criar_tabelas, fechar
from app.modules.configuracoes.repository import ESQUEMA as ESQUEMA_CONFIGURACOES
from app.modules.mensagens.repository import ESQUEMA as ESQUEMA_MENSAGENS

ARQUIVO = Path(__file__).resolve().parents[2] / "data" / "cobranca.db"


def _ler(sqlite, tabela):
    try:
        return [dict(linha) for linha in sqlite.execute(f"SELECT * FROM {tabela}")]
    except sqlite3.OperationalError:  # a tabela nem chegou a existir
        return []


def _data(texto):
    return datetime.fromisoformat(texto) if texto else None


def migrar():
    if not ARQUIVO.exists():
        print("Não há SQLite para migrar.")
        return
    sqlite = sqlite3.connect(ARQUIVO)
    sqlite.row_factory = sqlite3.Row
    criar_tabelas(ESQUEMA_CONFIGURACOES, ESQUEMA_MENSAGENS)

    with conectar_sistema() as pg:  # tudo ou nada
        for c in _ler(sqlite, "configuracao"):
            pg.execute(
                "INSERT INTO configuracao (chave, valor) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                (c["chave"], c["valor"]),
            )
        for b in _ler(sqlite, "cliente_bloqueado"):
            pg.execute(
                "INSERT INTO cliente_bloqueado (cliente_id, codigo, nome, motivo, data_hora) "
                "VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
                (b["cliente_id"], b["codigo"], b["nome"], b["motivo"], _data(b["data_hora"])),
            )
        for e in _ler(sqlite, "envio"):
            pg.execute(
                """INSERT INTO envio (id, data_hora, canal, cliente_id, codigo_cliente, cliente,
                       empresa_id, destino, destino_real, modo_teste, qtd_titulos, total, status,
                       erro, id_externo, entrega, entrega_em, entrega_detalhe)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                   ON CONFLICT DO NOTHING""",
                (e["id"], _data(e["data_hora"]), e["canal"], e["cliente_id"], e["codigo_cliente"],
                 e["cliente"], e["empresa_id"], e["destino"], e["destino_real"], bool(e["modo_teste"]),
                 e["qtd_titulos"], e["total"], e["status"], e["erro"], e["id_externo"],
                 e.get("entrega"), e.get("entrega_em"), e.get("entrega_detalhe")),
            )
        for t in _ler(sqlite, "envio_titulo"):
            pg.execute(
                "INSERT INTO envio_titulo (envio_id, titulo, valor, vencimento) "
                "VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING",
                (t["envio_id"], t["titulo"], t["valor"], t["vencimento"]),
            )
        # o próximo envio continua a numeração de onde parou
        pg.execute("SELECT setval('envio_id_seq', GREATEST((SELECT MAX(id) FROM envio), 1))")

        for tabela in ("configuracao", "cliente_bloqueado", "envio", "envio_titulo"):
            antes = len(_ler(sqlite, tabela))
            agora = pg.execute(f"SELECT COUNT(*) AS n FROM {tabela}").fetchone()["n"]
            print(f"{tabela:18} SQLite: {antes:3}  ->  Supabase: {agora:3}")
    sqlite.close()


if __name__ == "__main__":
    try:
        migrar()
    finally:
        fechar()
