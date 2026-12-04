from fastapi import APIRouter, File, Form, HTTPException, Query, Request, Response, UploadFile

from pydantic import BaseModel

from app.modules.mensagens import conversas, service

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


@router.get("/whatsapp/clientes/{cliente_id}/previa")
def previa_whatsapp(cliente_id: int, empresa_id: int | None = None):
    """Mostra a mensagem de WhatsApp que seria enviada, SEM enviar."""
    try:
        return service.previa_whatsapp(cliente_id, empresa_id)
    except (service.NaoEncontrado, service.EnvioRecusado) as erro:
        raise _erro_para_http(erro) from None


@router.post("/whatsapp/clientes/{cliente_id}")
def enviar_whatsapp(request: Request, cliente_id: int, empresa_id: int | None = None):
    try:
        return service.enviar_whatsapp_cobranca(cliente_id, empresa_id, request.state.usuario)
    except (service.NaoEncontrado, service.EnvioRecusado, service.ErroEnvio) as erro:
        raise _erro_para_http(erro) from None


# ---------- conversas do WhatsApp (tela Mensagens) ----------
class Resposta(BaseModel):
    texto: str


def _recusa(erro: Exception) -> HTTPException:
    return HTTPException(status_code=422, detail=str(erro))


@router.get("/conversas")
def listar_conversas():
    return conversas.listar()


@router.get("/conversas/midia/{midia_id}")
def baixar_midia(midia_id: str):
    """Foto/PDF/áudio de uma conversa (a Meta guarda; aqui só repassa para a tela)."""
    try:
        conteudo, tipo = conversas.baixar_midia(midia_id)
    except conversas.ConversaRecusada as erro:
        raise HTTPException(status_code=404, detail=str(erro)) from None
    except service.ErroEnvio as erro:
        raise _erro_para_http(erro) from None
    # O arquivo não muda: o navegador guarda por 1 dia e não pede de novo.
    return Response(conteudo, media_type=tipo, headers={"Cache-Control": "private, max-age=86400"})


@router.get("/conversas/{telefone}")
def abrir_conversa(telefone: str):
    try:
        return conversas.abrir(telefone)
    except conversas.ConversaRecusada as erro:
        raise HTTPException(status_code=404, detail=str(erro)) from None


@router.post("/conversas/{telefone}/lida")
def marcar_lida(telefone: str):
    return {"marcadas": conversas.marcar_lidas(telefone)}


@router.post("/conversas/{telefone}")
def responder(request: Request, telefone: str, resposta: Resposta):
    try:
        return conversas.responder(telefone, resposta.texto, request.state.usuario)
    except conversas.ConversaRecusada as erro:
        raise _recusa(erro) from None
    except service.ErroEnvio as erro:
        raise _erro_para_http(erro) from None


@router.post("/conversas/{telefone}/arquivo")
def enviar_arquivo(
    request: Request, telefone: str, arquivo: UploadFile = File(...), legenda: str = Form("")
):
    conteudo = arquivo.file.read(16 * 1024 * 1024 + 1)  # nunca lê mais que o máximo + 1 byte
    try:
        return conversas.enviar_arquivo(
            telefone, conteudo, arquivo.content_type, arquivo.filename or "arquivo",
            legenda, request.state.usuario,
        )
    except conversas.ConversaRecusada as erro:
        raise _recusa(erro) from None
    except service.ErroEnvio as erro:
        raise _erro_para_http(erro) from None


@router.post("/conversas/{telefone}/cobranca")
def cobrar_pela_conversa(request: Request, telefone: str):
    """Manda a mensagem de cobrança (modelo aprovado) para o cliente desta conversa."""
    try:
        cliente_id = conversas.cliente_da_conversa(telefone)
        return service.enviar_whatsapp_cobranca(cliente_id, None, request.state.usuario)
    except conversas.ConversaRecusada as erro:
        raise _recusa(erro) from None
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
