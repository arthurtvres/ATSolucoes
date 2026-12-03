from fastapi import APIRouter, HTTPException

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
def enviar_email(cliente_id: int, empresa_id: int | None = None):
    try:
        return service.enviar_email_cobranca(cliente_id, empresa_id)
    except (service.NaoEncontrado, service.EnvioRecusado, service.ErroEnvio) as erro:
        raise _erro_para_http(erro) from None


@router.get("/envios")
def listar_envios(limite: int = 50):
    return service.listar_envios(limite)


@router.get("/ultimos-envios")
def ultimos_envios():
    """{cliente_id: data da última cobrança} — a tela mostra "Cobrado há X dias"."""
    return service.ultimos_envios()


@router.get("/metricas")
def metricas():
    return service.metricas()
