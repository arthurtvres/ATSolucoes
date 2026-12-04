"""Banco do SISTEMA (Postgres no Supabase).

Guarda o que é NOSSO: usuários, configurações e histórico de envios.
Nunca grava no banco do ERP. Cada módulo declara as próprias tabelas (ESQUEMA no repository).

Usa um "pool": algumas conexões ficam abertas e são reaproveitadas, porque abrir
uma conexão nova até São Paulo a cada pedido deixaria as telas lentas.
"""

from psycopg.rows import dict_row
from psycopg.types.numeric import FloatLoader
from psycopg_pool import ConnectionPool

from app.core.config import settings


def _preparar(conexao):
    # Valores numeric (dinheiro) chegam como float, igual ao resto do sistema.
    conexao.adapters.register_loader("numeric", FloatLoader)


_pool = ConnectionPool(
    kwargs={
        "host": settings.sistema_db_host,
        "port": settings.sistema_db_port,
        "dbname": settings.sistema_db_name,
        "user": settings.sistema_db_user,
        "password": settings.sistema_db_password,
        "sslmode": "require",
        "row_factory": dict_row,
    },
    configure=_preparar,
    min_size=1,
    max_size=5,
    open=False,  # abre na primeira vez que alguém pedir uma conexão
)


def conectar_sistema():
    """Uso: `with conectar_sistema() as conexao: ...`
    Ao sair do bloco sem erro, grava (commit). Com erro, desfaz tudo (rollback)."""
    if _pool.closed:
        _pool.open(wait=True, timeout=15)
    return _pool.connection()


def criar_tabelas(*esquemas: str):
    """Cria as tabelas que ainda não existem. Roda uma vez quando o backend sobe."""
    with conectar_sistema() as conexao:
        for esquema in esquemas:
            conexao.execute(esquema)


def fechar():
    """Fecha as conexões abertas (quando o backend desliga ou um script termina)."""
    _pool.close()
