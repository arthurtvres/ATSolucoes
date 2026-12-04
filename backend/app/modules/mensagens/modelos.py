"""Texto dos e-mails. Para mudar o que o cliente lê, é aqui."""

from html import escape

from app.core.config import settings
from app.core.formatar import data_br, moeda

ASSUNTO = "Títulos em aberto - Auto e Auto Peças"


def cobranca(cliente, titulos, email_do_cliente: str, modo_teste: bool):
    """Monta o e-mail de cobrança. Devolve (assunto, html, texto)."""
    nome = cliente["nome"].strip()
    codigo = cliente["codigo"]
    qtd = len(titulos)
    total = sum(t["valor"] for t in titulos)
    palavra = "título" if qtd == 1 else "títulos"
    assinatura = settings.email_nome_remetente

    assunto = ("[TESTE] " if modo_teste else "") + ASSUNTO

    # ---------- versão em texto simples ----------
    linhas = [
        f"- Documento {t['documento'] or '-'} | vencimento {data_br(t['vencimento'])} | {moeda(t['valor'])}"
        for t in titulos
    ]
    texto = "\n".join(
        ([f"*** TESTE: no envio de verdade, este e-mail iria para {email_do_cliente} ***", ""] if modo_teste else [])
        + [
            f"Olá, {nome}.",
            "",
            f"Identificamos {qtd} {palavra} em aberto no seu cadastro (código {codigo}):",
            "",
            *linhas,
            "",
            f"Total em aberto: {moeda(total)}",
            "",
            "Se o pagamento já foi feito, por favor desconsidere esta mensagem.",
            "Para tirar dúvidas ou negociar, é só responder este e-mail.",
            "",
            "Atenciosamente,",
            assinatura,
        ]
    )

    # ---------- versão HTML (simples: só a logo como imagem, para não cair no spam) ----------
    # Assinatura no fim: logo pequena à esquerda, texto à direita.
    logo = (
        '<td style="padding-right:12px;vertical-align:middle;">'
        f'<img src="{escape(settings.email_logo_url)}" alt="Auto &amp; Auto Peças Automotivas" '
        'width="80" style="display:block;border:0;"></td>'
        if settings.email_logo_url
        else ""
    )
    assinatura_html = (
        '<table style="border-collapse:collapse;margin-top:8px;"><tr>'
        f"{logo}"
        f'<td style="vertical-align:middle;">Atenciosamente,<br>{escape(assinatura)}</td>'
        "</tr></table>"
    )
    aviso_teste = (
        '<p style="background:#fff3cd;border:1px solid #e0c36a;padding:8px 12px;">'
        f"<b>TESTE:</b> no envio de verdade, este e-mail iria para <b>{escape(email_do_cliente)}</b>.</p>"
        if modo_teste
        else ""
    )
    linhas_html = "".join(
        "<tr>"
        f'<td style="padding:4px 12px 4px 0;">{escape(t["documento"] or "-")}</td>'
        f'<td style="padding:4px 12px 4px 0;">{data_br(t["vencimento"])}</td>'
        f'<td style="padding:4px 0;text-align:right;">{moeda(t["valor"])}</td>'
        "</tr>"
        for t in titulos
    )
    html = f"""<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;padding:20px 24px;">
{aviso_teste}
<p>Olá, {escape(nome)}.</p>
<p>Identificamos <b>{qtd} {palavra}</b> em aberto no seu cadastro (código {codigo}):</p>
<table style="border-collapse:collapse;font-size:13px;">
<tr><th style="text-align:left;padding:4px 12px 4px 0;border-bottom:1px solid #999;">Documento</th>
<th style="text-align:left;padding:4px 12px 4px 0;border-bottom:1px solid #999;">Vencimento</th>
<th style="text-align:right;padding:4px 0;border-bottom:1px solid #999;">Valor</th></tr>
{linhas_html}
</table>
<p><b>Total em aberto: {moeda(total)}</b></p>
<p>Se o pagamento já foi feito, por favor desconsidere esta mensagem.<br>
Para tirar dúvidas ou negociar, é só responder este e-mail.</p>
{assinatura_html}
</div>"""

    return assunto, html, texto


# ---------- WhatsApp ----------
# O texto fica aprovado na Meta (modelo "cobranca_titulos_em_aberto"); aqui é só a cópia
# para mostrar na tela como vai chegar. Se mudar lá, mude aqui também.
TEXTO_WHATSAPP = (
    "Olá, {1}! Aqui é da Auto e Auto Peças.\n\n"
    "Identificamos {2} título(s) em aberto, no valor total de {3}.\n\n"
    "Se já realizou o pagamento, por favor desconsidere esta mensagem. "
    "Para negociar ou tirar dúvidas, é só responder aqui."
)


def whatsapp_cobranca(cliente, titulos):
    """Devolve (parâmetros do modelo, texto como o cliente vai ver)."""
    nome = (cliente.get("nome_fantasia") or cliente["nome"]).strip()
    parametros = [nome, str(len(titulos)), moeda(sum(t["valor"] for t in titulos))]
    texto = TEXTO_WHATSAPP
    for i, valor in enumerate(parametros, start=1):
        texto = texto.replace("{" + str(i) + "}", valor)
    return parametros, texto
