"""Fala com a API oficial do WhatsApp (Meta). Só sabe mandar mensagens; não sabe nada de cobrança."""

import json
import urllib.error
import urllib.request
import uuid

from app.core.config import settings
from app.modules.mensagens.brevo import ErroEnvio  # mesmo tipo de erro do e-mail

TEMPO_LIMITE = 20  # segundos

# Erros da Meta traduzidos para quem usa o sistema (pelo código do erro).
ERROS_META = {
    190: "O token do WhatsApp expirou ou está errado. Gere outro na Meta e troque no arquivo .env.",
    131030: "Este número não está liberado no número de teste da Meta. Cadastre-o em 'Destinatário' no painel.",
    131026: "Não deu para entregar: o número não tem WhatsApp ou não aceita mensagens da empresa.",
    131047: "Passaram 24h desde a última mensagem do cliente. Só dá para enviar a mensagem de cobrança aprovada.",
    132001: "O modelo de mensagem não existe ou ainda não foi aprovado pela Meta.",
    132000: "O modelo de mensagem recebeu dados a mais ou a menos do que precisa.",
    131056: "Muitas mensagens seguidas para o mesmo número. Espere um pouco e tente de novo.",
    130429: "Muitas mensagens seguidas. Espere um pouco e tente de novo.",
}


def _url(caminho: str) -> str:
    return f"https://graph.facebook.com/{settings.whatsapp_versao_api}/{caminho}"


def _chamar(pedido: urllib.request.Request, ler=json.load):
    """Faz o pedido à Meta com o token. Erros viram ErroEnvio com mensagem para a tela."""
    if not (settings.whatsapp_token and settings.whatsapp_numero_id):
        raise ErroEnvio("O WhatsApp não está configurado. Coloque WHATSAPP_TOKEN e WHATSAPP_NUMERO_ID no .env.")
    pedido.add_header("Authorization", f"Bearer {settings.whatsapp_token}")
    try:
        with urllib.request.urlopen(pedido, timeout=TEMPO_LIMITE) as resposta:
            return ler(resposta)
    except urllib.error.HTTPError as erro:
        try:
            dados = json.load(erro).get("error", {})
        except ValueError:
            dados = {}
        codigo = dados.get("code")
        mensagem = ERROS_META.get(codigo, "O WhatsApp recusou a mensagem.")
        raise ErroEnvio(mensagem, f"HTTP {erro.code} | código {codigo} | {dados.get('message', '')}") from None
    except (urllib.error.URLError, TimeoutError) as erro:
        raise ErroEnvio("Não deu para falar com o WhatsApp. Confira a internet.", str(erro)) from None


def _post(corpo: dict) -> str:
    """Manda uma mensagem e devolve o código dela (wamid)."""
    pedido = urllib.request.Request(
        _url(f"{settings.whatsapp_numero_id}/messages"),
        data=json.dumps({"messaging_product": "whatsapp", **corpo}).encode(),
        method="POST",
        headers={"Content-Type": "application/json"},
    )
    return _chamar(pedido)["messages"][0]["id"]


def enviar_modelo(numero: str, modelo: str, idioma: str, parametros: list[str] = ()) -> str:
    """Mensagem com modelo aprovado (a única permitida fora da janela de 24h)."""
    modelo_dados = {"name": modelo, "language": {"code": idioma}}
    if parametros:
        modelo_dados["components"] = [
            {"type": "body", "parameters": [{"type": "text", "text": str(p)} for p in parametros]}
        ]
    return _post({"to": numero, "type": "template", "template": modelo_dados})


def enviar_texto(numero: str, texto: str) -> str:
    """Mensagem livre. Só funciona até 24h depois da última mensagem do cliente."""
    return _post({"to": numero, "type": "text", "text": {"body": texto}})


# ---------- arquivos (fotos e PDFs) ----------
def subir_midia(conteudo: bytes, tipo_mime: str, nome: str) -> str:
    """Manda o arquivo para a Meta guardar e devolve o código dele (vale 30 dias)."""
    fronteira = uuid.uuid4().hex
    nome = nome.replace('"', "")

    def campo(nome_campo: str, valor: str) -> bytes:
        return f'--{fronteira}\r\nContent-Disposition: form-data; name="{nome_campo}"\r\n\r\n{valor}\r\n'.encode()

    corpo = (
        campo("messaging_product", "whatsapp")
        + campo("type", tipo_mime)
        + f'--{fronteira}\r\nContent-Disposition: form-data; name="file"; filename="{nome}"\r\n'
          f"Content-Type: {tipo_mime}\r\n\r\n".encode()
        + conteudo
        + f"\r\n--{fronteira}--\r\n".encode()
    )
    pedido = urllib.request.Request(
        _url(f"{settings.whatsapp_numero_id}/media"),
        data=corpo,
        method="POST",
        headers={"Content-Type": f"multipart/form-data; boundary={fronteira}"},
    )
    return _chamar(pedido)["id"]


def enviar_midia(numero: str, tipo: str, midia_id: str, legenda: str | None = None,
                 nome_arquivo: str | None = None) -> str:
    """tipo: "image" ou "document". Só funciona dentro das 24h, como texto livre."""
    dados = {"id": midia_id}
    if legenda:
        dados["caption"] = legenda
    if tipo == "document" and nome_arquivo:
        dados["filename"] = nome_arquivo
    return _post({"to": numero, "type": tipo, tipo: dados})


def baixar_midia(midia_id: str) -> tuple[bytes, str]:
    """(conteúdo, tipo) de um arquivo que está na Meta (recebido ou enviado)."""
    info = _chamar(urllib.request.Request(_url(midia_id)))
    conteudo = _chamar(urllib.request.Request(info["url"]), ler=lambda r: r.read())
    return conteudo, info.get("mime_type") or "application/octet-stream"
