"""Rota que a Meta chama quando algo acontece no WhatsApp (mensagem chegou, foi entregue, foi lida).

É a ÚNICA rota aberta sem login, porque quem chama é a Meta. Para ninguém se passar por ela,
cada aviso vem assinado com a chave secreta do app, e a assinatura é conferida aqui.
"""

import hashlib
import hmac
import json
import logging

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import PlainTextResponse

from app.core.config import settings
from app.modules.mensagens import conversas

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp (Meta)"])
log = logging.getLogger("whatsapp.webhook")


@router.get("/webhook", response_class=PlainTextResponse)
def verificar(
    modo: str = Query("", alias="hub.mode"),
    token: str = Query("", alias="hub.verify_token"),
    desafio: str = Query("", alias="hub.challenge"),
):
    """Quando cadastramos o webhook, a Meta chama aqui uma vez para confirmar que o endereço é nosso."""
    combinado = settings.whatsapp_verify_token
    if modo == "subscribe" and combinado and hmac.compare_digest(token, combinado):
        return desafio
    raise HTTPException(status_code=403, detail="Token de verificação não confere.")


def _assinatura_valida(corpo: bytes, assinatura: str) -> bool:
    if not settings.whatsapp_app_secret or not assinatura.startswith("sha256="):
        return False
    esperado = hmac.new(settings.whatsapp_app_secret.encode(), corpo, hashlib.sha256).hexdigest()
    return hmac.compare_digest(esperado, assinatura.removeprefix("sha256="))


@router.post("/webhook")
async def receber(request: Request):
    corpo = await request.body()
    if not _assinatura_valida(corpo, request.headers.get("x-hub-signature-256", "")):
        raise HTTPException(status_code=403, detail="Assinatura inválida.")
    try:
        tratados = conversas.processar_aviso(json.loads(corpo))
    except Exception:  # nunca devolve erro para a Meta (ela ficaria reenviando); só registra no log
        log.exception("Falha ao processar aviso do WhatsApp")
        tratados = 0
    return {"ok": True, "tratados": tratados}
