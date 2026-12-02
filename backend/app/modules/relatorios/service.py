from app.modules.clientes import repository as clientes
from app.modules.configuracoes import service as configuracoes
from app.modules.empresas import repository as empresas
from app.modules.relatorios import pdf
from app.modules.titulos import repository as titulos

DIAS_MAX = 365
LIMITE = 100000


def pdf_titulos_em_atraso(cliente_id: int, empresa_id: int | None = None):
    """Devolve (pdf, código do cliente), ou None se o cliente não existe.

    Usa a mesma regra da lista da tela: os mesmos títulos que aparecem para esse cliente.
    Com empresa_id, só os títulos daquela empresa (e o nome dela aparece no relatório).
    """
    cliente = clientes.buscar_cliente(cliente_id)
    if cliente is None:
        return None

    lista = titulos.listar_titulos_em_atraso(
        configuracoes.dias_para_cobrar(), DIAS_MAX, LIMITE, cliente_id, empresa_id
    )
    empresa = empresas.buscar_empresa(empresa_id) if empresa_id else None
    return pdf.montar(cliente, lista, empresa["nome"] if empresa else None), cliente["codigo"]
