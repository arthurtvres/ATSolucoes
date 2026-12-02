from app.core.database import conectar

SQL_CLIENTE = """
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
WHERE c.i_cdparceiro = %(cliente_id)s
LIMIT 1
"""


def buscar_cliente(cliente_id: int):
    with conectar() as conexao:
        return conexao.execute(SQL_CLIENTE, {"cliente_id": cliente_id}).fetchone()
