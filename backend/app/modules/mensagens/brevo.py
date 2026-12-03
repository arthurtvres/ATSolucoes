"""Fala com o Brevo. Só sabe mandar um e-mail; não sabe nada de cobrança."""

import json
import urllib.error
import urllib.parse
import urllib.request

from app.core.config import settings

URL = "https://api.brevo.com/v3/smtp/email"
TEMPO_LIMITE = 20  # segundos

# Erros do Brevo traduzidos para quem usa o sistema.
ERROS_HTTP = {
    400: "O Brevo recusou o e-mail. Confira se o endereço do cliente está certo.",
    401: "A chave do Brevo está errada ou expirou. Gere outra e troque no arquivo .env.",
    402: "A conta do Brevo está sem envios disponíveis ou ainda não foi liberada.",
    403: "A chave do Brevo não tem permissão para enviar e-mails (E-mails transacionais = Todos).",
    429: "Muitos envios seguidos. Espere um pouco e tente de novo (o plano grátis tem 300 por dia).",
}


class ErroEnvio(Exception):
    """Erro com uma mensagem simples (para a tela) e o detalhe técnico (para o registro)."""

    def __init__(self, mensagem: str, detalhe: str = ""):
        super().__init__(mensagem)
        self.detalhe = detalhe


def enviar(para_email: str, para_nome: str, assunto: str, html: str, texto: str) -> str | None:
    """Manda um e-mail pelo Brevo e devolve o código do envio. Dá ErroEnvio se falhar."""
    if not settings.brevo_api_key:
        raise ErroEnvio("A chave do Brevo não está configurada. Coloque BREVO_API_KEY no arquivo .env.")

    corpo = {
        "sender": {"name": settings.email_nome_remetente, "email": settings.email_remetente},
        "to": [{"email": para_email, "name": para_nome}],
        "replyTo": {"email": settings.email_responder_para},
        "subject": assunto,
        "htmlContent": html,
        "textContent": texto,
        "tags": ["cobranca"],
    }
    pedido = urllib.request.Request(
        URL,
        data=json.dumps(corpo).encode("utf-8"),
        method="POST",
        headers={
            "api-key": settings.brevo_api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )

    try:
        with urllib.request.urlopen(pedido, timeout=TEMPO_LIMITE) as resposta:
            dados = json.loads(resposta.read() or b"{}")
    except urllib.error.HTTPError as erro:
        detalhe = erro.read().decode("utf-8", "replace")[:500]
        mensagem = ERROS_HTTP.get(erro.code, f"O Brevo recusou o envio (erro {erro.code}).")
        raise ErroEnvio(mensagem, f"HTTP {erro.code}: {detalhe}") from None
    except (urllib.error.URLError, TimeoutError) as erro:
        raise ErroEnvio(
            "Não deu para falar com o Brevo. Confira a internet do computador do sistema.",
            str(erro),
        ) from None

    return dados.get("messageId")


# ---------- o e-mail chegou? ----------
URL_EVENTOS = "https://api.brevo.com/v3/smtp/statistics/events"

# Eventos do Brevo que querem dizer "não chegou", com a explicação para a tela.
FALHAS = {
    "hardBounces": "O endereço de e-mail não existe ou recusou a mensagem.",
    "blocked": "O Brevo bloqueou o envio para este endereço.",
    "invalid": "O endereço de e-mail é inválido.",
    "error": "Erro ao entregar o e-mail.",
}


def situacao_entrega(message_id: str):
    """Pergunta ao Brevo o que aconteceu com um e-mail. Só consulta, não envia nada.

    Devolve (entrega, quando, detalhe), onde entrega é:
    'aberto' (cliente abriu), 'entregue', 'falhou' (voltou) ou 'pendente' (sem confirmação ainda).
    """
    url = URL_EVENTOS + "?" + urllib.parse.urlencode({"messageId": message_id, "limit": 50})
    pedido = urllib.request.Request(
        url, headers={"api-key": settings.brevo_api_key, "Accept": "application/json"}
    )
    with urllib.request.urlopen(pedido, timeout=TEMPO_LIMITE) as resposta:
        eventos = json.loads(resposta.read() or b"{}").get("events", [])

    def primeiro(*nomes):
        datas = [e.get("date") for e in eventos if e.get("event") in nomes]
        return min(datas) if datas else None

    for nome, explicacao in FALHAS.items():
        quando = primeiro(nome)
        if quando:
            return "falhou", quando, explicacao
    quando = primeiro("opened", "clicks")
    if quando:
        return "aberto", quando, "O cliente abriu o e-mail."
    quando = primeiro("delivered")
    if quando:
        detalhe = "Marcado como spam pelo cliente." if primeiro("spam") else "Entregue na caixa do cliente."
        return "entregue", quando, detalhe
    return "pendente", None, None
