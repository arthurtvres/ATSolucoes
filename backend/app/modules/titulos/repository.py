from app.core.database import conectar

SQL_TITULOS_EM_ATRASO = """
SELECT
    t.i_cdtitulo                                   AS titulo,
    t.i_cdparceiro                                 AS cliente_id,
    c.i_cdcliente                                  AS codigo_cliente,
    t.i_cdempresa                                  AS empresa_id,
    c.c_nome                                       AS cliente,
    t.c_documento                                  AS documento,
    tt.c_sigla                                     AS tipo,
    t.d_vencimento::date                           AS vencimento,
    t.n_vrtitulo - COALESCE(t.n_vracerto, 0)       AS valor,
    CURRENT_DATE - t.d_vencimento::date            AS dias_atraso,
    c.c_email                                      AS email,
    c.c_telefone                                   AS telefone1,
    c.c_telefone2                                  AS telefone2,
    c.c_telefone3                                  AS telefone3,
    c.c_telefone4                                  AS telefone4
FROM dados.titulo t
JOIN dados.tipotitulo tt ON tt.i_cdtipotitulo = t.i_cdtipotitulo
JOIN dados.cliente c     ON c.i_cdparceiro = t.i_cdparceiro
WHERE t.f_tpmov = 'C'
  AND t.d_quitacao IS NULL
  AND t.f_validado = 'S'
  AND t.f_status <> 'C'
  AND t.n_vrtitulo > 0
  AND tt.f_tipo = 'A'
  AND t.d_vencimento::date < CURRENT_DATE
  AND CURRENT_DATE - t.d_vencimento::date <= %(dias_max)s
  AND CURRENT_DATE - t.d_vencimento::date >= %(dias_para_cobrar)s
  AND (%(cliente_id)s::int IS NULL OR t.i_cdparceiro = %(cliente_id)s::int)
  AND (%(empresa_id)s::int IS NULL OR t.i_cdempresa = %(empresa_id)s::int)
ORDER BY dias_atraso DESC
LIMIT %(limite)s
"""

# cliente_id e empresa_id são opcionais: sem eles traz tudo; com eles, só daquele cliente/empresa.
def listar_titulos_em_atraso(
    dias_para_cobrar: int,
    dias_max: int,
    limite: int,
    cliente_id: int | None = None,
    empresa_id: int | None = None,
):
    with conectar() as conexao:
        return conexao.execute(
            SQL_TITULOS_EM_ATRASO,
            {
                "dias_para_cobrar": dias_para_cobrar,
                "dias_max": dias_max,
                "limite": limite,
                "cliente_id": cliente_id,
                "empresa_id": empresa_id,
            },
        ).fetchall()


SQL_SITUACAO = """
SELECT t.i_cdtitulo AS titulo, t.d_quitacao::date AS quitado_em
FROM dados.titulo t
WHERE t.i_cdtitulo = ANY(%(ids)s)
"""


def situacao(ids: list[int]):
    """Data de quitação (ou None) de cada título da lista, esteja ele em aberto ou pago."""
    if not ids:
        return []
    with conectar() as conexao:
        return conexao.execute(SQL_SITUACAO, {"ids": ids}).fetchall()

    