from app.core.database import conectar

SQL_EMPRESAS = """
SELECT
    e.i_cdempresa                              AS id,
    COALESCE(NULLIF(TRIM(e.c_nomefantasia), ''), e.c_nome) AS nome,
    ci.c_nomecidade                            AS cidade,
    ci.c_uf                                    AS uf
FROM dados.empresa e
LEFT JOIN dados.cidade ci ON ci.i_cdcidade = e.i_cdcidade
WHERE e.f_situacao = 'A'
ORDER BY e.i_cdempresa
"""


def listar_empresas():
    with conectar() as conexao:
        return conexao.execute(SQL_EMPRESAS).fetchall()


def buscar_empresa(empresa_id: int):
    return next((e for e in listar_empresas() if e["id"] == empresa_id), None)
