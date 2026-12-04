from fastapi import APIRouter, HTTPException, Query, Request

from app.modules.mensagens import service

router = APIRouter(prefix="/mensagens", tags=["Mensagens"])


def _erro_para_http(erro: Exception) -> HTTPException:
    """Tratamento de erros: cada tipo de problema vira uma resposta clara para a tela."""
    if isinstance(erro, service.NaoEncontrado):
        return HTTPException(status_code=404, detail=str(erro))
    if isinstance(erro, service.EnvioRecusado):
        return HTTPException(status_code=422, detail=str(erro))
    return HTTPException(status_code=502, detail=str(erro))  # falha no Brevo


@router.get("/status")
def status():
    return service.status()


@router.get("/email/clientes/{cliente_id}/previa")
def previa_email(cliente_id: int, empresa_id: int | None = None):
    """Mostra o e-mail que seria enviado, SEM enviar."""
    try:
        return service.previa(cliente_id, empresa_id)
    except (service.NaoEncontrado, service.EnvioRecusado) as erro:
        raise _erro_para_http(erro) from None


@router.post("/email/clientes/{cliente_id}")
def enviar_email(request: Request, cliente_id: int, empresa_id: int | None = None):
    try:
        return service.enviar_email_cobranca(cliente_id, empresa_id, request.state.usuario)
    except (service.NaoEncontrado, service.EnvioRecusado, service.ErroEnvio) as erro:
        raise _erro_para_http(erro) from None


@router.get("/envios")
def buscar_envios(
    pagina: int = Query(1, ge=1),
    por_pagina: int = Query(20, ge=1, le=100),
    data_inicio: str | None = None,
    data_fim: str | None = None,
    cliente_id: int | None = None,
    status: str | None = None,
    modo: str | None = None,
    busca: str | None = None,
):
    """Histórico de envios. Filtros: período (aaaa-mm-dd), cliente, situação
    (enviado/erro), modo (real/teste) e busca por cliente ou código do título."""
    return service.buscar_envios(
        pagina,
        por_pagina,
        data_inicio=data_inicio,
        data_fim=data_fim,
        cliente_id=cliente_id,
        status=status,
        modo=modo,
        busca=busca,
    )


@router.get("/ultimos-envios")
def ultimos_envios():
    """{cliente_id: {data_hora, entrega, detalhe}} — a tela mostra a bolinha e "Cobrado há X dias"."""
    return service.ultimos_envios()


@router.post("/atualizar-entregas")
def atualizar_entregas():
    """Pergunta ao Brevo se os e-mails pendentes chegaram (só consulta, não envia nada)."""
    return service.atualizar_entregas()


@router.get("/metricas")
def metricas(cliente_id: int | None = None):
    """Métricas gerais; com cliente_id, só daquele cliente."""
    return service.metricas(cliente_id)
