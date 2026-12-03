from app.core.database import conectar

SQL_BASE = """
SELECT
    c.i_cdparceiro                          AS cliente_id,
    c.i_cdcliente                           AS codigo,
    c.c_nome                                AS nome,
    c.c_nomefantas                          AS nome_fantasia,
    COALESCE(NULLIF(TRIM(c.c_cnpj), ''), NULLIF(TRIM(c.c_cpf), '')) AS documento,
    c.c_endereco                            AS endereco,
    c.c_numend                              AS numero,
    c.c_bairro                              AS bairro,
    c.c_cep                                 AS cep,
    ci.c_nomecidade                         AS cidade,
    ci.c_uf                                 AS uf,
    c.c_telefone                            AS telefone,
    c.c_email                               AS email
FROM dados.cliente c
LEFT JOIN dados.cidade ci ON ci.i_cdcidade = c.i_cdcidade
"""


def buscar_cliente(cliente_id: int):
    """Busca pelo id interno (i_cdparceiro), que é o que liga título e cliente."""
    with conectar() as conexao:
        return conexao.execute(
            SQL_BASE + " WHERE c.i_cdparceiro = %(valor)s LIMIT 1", {"valor": cliente_id}
        ).fetchone()


CAMPOS_PESQUISA = """
SELECT
    c.i_cdparceiro  AS cliente_id,
    c.i_cdcliente   AS codigo,
    c.c_nome        AS nome,
    c.c_nomefantas  AS nome_fantasia
FROM dados.cliente c
"""

# Digitou número: códigos que COMEÇAM com ele, em ordem de código (1, 10, 100, 1000...).
SQL_POR_CODIGO = CAMPOS_PESQUISA + """
WHERE c.i_cdcliente::text LIKE %(comeca)s
ORDER BY c.i_cdcliente
LIMIT %(limite)s
"""

# Digitou texto: nome ou nome fantasia que CONTÉM o texto, em ordem alfabética.
SQL_POR_NOME = CAMPOS_PESQUISA + """
WHERE c.c_nome ILIKE %(contem)s OR c.c_nomefantas ILIKE %(contem)s
ORDER BY c.c_nome
LIMIT %(limite)s
"""


def pesquisar(termo: str, limite: int = 50):
    termo = termo.replace("%", "").replace("_", "").strip()
    sql = SQL_POR_CODIGO if termo.isdigit() else SQL_POR_NOME
    with conectar() as conexao:
        return conexao.execute(
            sql, {"comeca": f"{termo}%", "contem": f"%{termo}%", "limite": limite}
        ).fetchall()


def buscar_por_codigo(codigo: int):
    """Busca pelo código que as pessoas usam no ERP (i_cdcliente)."""
    with conectar() as conexao:
        return conexao.execute(
            SQL_BASE + " WHERE c.i_cdcliente = %(valor)s LIMIT 1", {"valor": codigo}
        ).fetchone()
