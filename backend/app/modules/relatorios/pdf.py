"""Desenho do PDF "Títulos em atraso" de um cliente.

Feito para imprimir: só preto e cinza, sem fundos coloridos, para gastar pouca tinta.
Aqui só se desenha; os dados vêm prontos.
"""

from datetime import datetime
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    HRFlowable,
    Image,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

SISTEMA = "AT"
EMPRESA = "Auto e Auto Peças Automotivas"

# Logo guardada no projeto (copiada do site da empresa). Se não existir, o PDF sai sem logo.
LOGO = Path(__file__).with_name("logo.png")
LOGO_ALTURA = 20 * mm
LOGO_LARGURA = LOGO_ALTURA * 520 / 383  # mantém a proporção da imagem original

PRETO = colors.black
CINZA = colors.HexColor("#555555")
CINZA_LINHA = colors.HexColor("#b5b5b5")

MARGEM = 15 * mm
LARGURA_UTIL = A4[0] - 2 * MARGEM


# ---------- formatações ----------
def moeda(valor) -> str:
    return "R$ " + f"{valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def formatar_documento(texto) -> str:
    digitos = "".join(c for c in (texto or "") if c.isdigit())
    if len(digitos) == 11:
        return f"{digitos[:3]}.{digitos[3:6]}.{digitos[6:9]}-{digitos[9:]}"
    if len(digitos) == 14:
        return f"{digitos[:2]}.{digitos[2:5]}.{digitos[5:8]}/{digitos[8:12]}-{digitos[12:]}"
    return texto or ""


def juntar(*partes, separador=" - ") -> str:
    return separador.join(p.strip() for p in partes if p and p.strip())


# ---------- estilos de texto ----------
def _estilo(nome, fonte="Helvetica", tamanho=9, cor=PRETO, **extra):
    return ParagraphStyle(nome, fontName=fonte, fontSize=tamanho, textColor=cor, leading=tamanho + 3, **extra)


ESTILO = {
    "empresa": _estilo("empresa", "Helvetica-Bold", 12),
    "sobretitulo": _estilo("sobretitulo", tamanho=8, cor=CINZA, alignment=TA_CENTER),
    "titulo": _estilo("titulo", "Helvetica-Bold", 14, alignment=TA_CENTER),
    "subtitulo": _estilo("subtitulo", tamanho=8.5, cor=CINZA, alignment=TA_CENTER),
    "rotulo": _estilo("rotulo", tamanho=8, cor=CINZA),
    "cliente": _estilo("cliente", "Helvetica-Bold", 11),
    "valor": _estilo("valor", "Helvetica-Bold", 9),
    "resumo": _estilo("resumo", tamanho=9.5),
    "nota": _estilo("nota", "Helvetica-Oblique", 8, CINZA),
    "celula": _estilo("celula", tamanho=8.5),
    "cabecalho": _estilo("cabecalho", "Helvetica-Bold", 8.5),
    "direita": _estilo("direita", tamanho=8.5, alignment=TA_RIGHT),
    "cabecalho_direita": _estilo("cabecalho_direita", "Helvetica-Bold", 8.5, alignment=TA_RIGHT),
}


def par(texto, estilo):
    return Paragraph(escape(str(texto)), ESTILO[estilo])


# ---------- rodapé de todas as páginas ----------
class PaginasNumeradas(canvas.Canvas):
    """Canvas que sabe quantas páginas o documento tem, para escrever 'Página 1 de 3'."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._estados = []

    def showPage(self):
        self._estados.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._estados)
        for estado in self._estados:
            self.__dict__.update(estado)
            self._rodape(total)
            super().showPage()
        super().save()

    def _rodape(self, total):
        largura, _ = A4
        self.setStrokeColor(CINZA_LINHA)
        self.setLineWidth(0.4)
        self.line(MARGEM, 13 * mm, largura - MARGEM, 13 * mm)
        self.setFillColor(CINZA)
        self.setFont("Helvetica", 7.5)
        gerado = datetime.now().strftime("%d/%m/%Y %H:%M")
        self.drawString(MARGEM, 9 * mm, f"Gerado pelo sistema {SISTEMA} em {gerado}")
        self.drawRightString(largura - MARGEM, 9 * mm, f"Página {self._pageNumber} de {total}")


# ---------- blocos do documento ----------
def bloco_cliente(cliente) -> Table:
    endereco = juntar(
        juntar(cliente["endereco"], cliente["numero"], separador=", "),
        cliente["bairro"],
    )
    cidade = juntar(cliente["cidade"], cliente["uf"], separador="/")

    # O código vem sempre primeiro: é por ele que o cliente é achado no sistema.
    linhas = [
        [par("Código do cliente", "rotulo"), par(cliente["codigo"], "cliente")],
        [par("Nome / Razão social", "rotulo"), par(cliente["nome"], "cliente")],
    ]
    nome_fantasia = (cliente["nome_fantasia"] or "").strip()
    if nome_fantasia and nome_fantasia != cliente["nome"].strip():
        linhas.append([par("Nome fantasia", "rotulo"), par(nome_fantasia, "valor")])

    campos = [
        ("CPF / CNPJ", formatar_documento(cliente["documento"])),
        ("Endereço", endereco),
        ("Cidade / UF", cidade),
        ("Telefone", cliente["telefone"]),
        ("E-mail", (cliente["email"] or "").lower()),
    ]
    for rotulo, valor in campos:
        if valor:  # campo vazio não ocupa linha
            linhas.append([par(rotulo, "rotulo"), par(valor, "valor")])

    tabela = Table(linhas, colWidths=[34 * mm, LARGURA_UTIL - 34 * mm], hAlign="LEFT")
    tabela.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 1.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
            ]
        )
    )
    return tabela


def linha_resumo(titulos) -> Paragraph:
    total = sum(t["valor"] for t in titulos)
    maior = max((t["dias_atraso"] for t in titulos), default=0)
    texto = (
        f"<b>{len(titulos)}</b> títulos em atraso"
        f" &nbsp;&nbsp;|&nbsp;&nbsp; Total em atraso <b>{moeda(total)}</b>"
        f" &nbsp;&nbsp;|&nbsp;&nbsp; Maior atraso <b>{maior}</b> dias"
    )
    return Paragraph(texto, ESTILO["resumo"])


def tabela_titulos(titulos) -> Table:
    cabecalho = [
        par("Documento", "cabecalho"),
        par("Tipo", "cabecalho"),
        par("Vencimento", "cabecalho"),
        par("Valor", "cabecalho_direita"),
        par("Dias de atraso", "cabecalho_direita"),
    ]
    linhas = [cabecalho]

    for t in titulos:
        linhas.append(
            [
                par(t["documento"] or "—", "celula"),
                par(t["tipo"], "celula"),
                par(t["vencimento"].strftime("%d/%m/%Y"), "celula"),
                par(moeda(t["valor"]), "direita"),
                par(t["dias_atraso"], "direita"),
            ]
        )

    total = sum(t["valor"] for t in titulos)
    linhas.append(
        [
            par("TOTAL", "cabecalho"),
            "",
            par(f"{len(titulos)} títulos", "celula"),
            par(moeda(total), "cabecalho_direita"),
            "",
        ]
    )

    larguras = [60 * mm, 24 * mm, 30 * mm, 34 * mm, LARGURA_UTIL - 148 * mm]
    ultima = len(linhas) - 1
    tabela = Table(linhas, colWidths=larguras, repeatRows=1, hAlign="LEFT")
    tabela.setStyle(
        TableStyle(
            [
                ("LINEBELOW", (0, 0), (-1, 0), 0.8, PRETO),
                ("LINEBELOW", (0, 1), (-1, ultima - 1), 0.25, CINZA_LINHA),
                ("LINEABOVE", (0, ultima), (-1, ultima), 0.8, PRETO),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    return tabela


# ---------- montagem ----------
def cabecalho_empresa() -> Table:
    """Topo do relatório, à esquerda: logo e, ao lado, o nome da empresa."""
    if LOGO.exists():
        celulas = [[Image(str(LOGO), width=LOGO_LARGURA, height=LOGO_ALTURA), par(EMPRESA, "empresa")]]
        larguras = [LOGO_LARGURA + 4 * mm, LARGURA_UTIL - LOGO_LARGURA - 4 * mm]
    else:
        celulas = [[par(EMPRESA, "empresa")]]
        larguras = [LARGURA_UTIL]

    tabela = Table(celulas, colWidths=larguras, hAlign="LEFT")
    tabela.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    return tabela


def montar(cliente, titulos, empresa=None) -> bytes:
    """Recebe o cliente e a lista de títulos e devolve o PDF pronto (em bytes).

    Se vier o nome de uma empresa, ele aparece no relatório (filtro por filial).
    """
    saida = BytesIO()
    documento = SimpleDocTemplate(
        saida,
        pagesize=A4,
        leftMargin=MARGEM,
        rightMargin=MARGEM,
        topMargin=10 * mm,
        bottomMargin=20 * mm,
        title=f"Títulos em atraso - {cliente['nome']}",
        author=SISTEMA,
    )

    hoje = datetime.now().strftime("%d/%m/%Y")
    divisor = HRFlowable(width="100%", thickness=0.5, color=CINZA_LINHA, spaceBefore=4, spaceAfter=4)

    conteudo = [
        cabecalho_empresa(),
        Spacer(1, 2 * mm),
        par("RELATÓRIO DE COBRANÇA", "sobretitulo"),
        par("Títulos em atraso", "titulo"),
        par(juntar(f"Posição em {hoje}", empresa, separador="  ·  "), "subtitulo"),
        Spacer(1, 2 * mm),
        bloco_cliente(cliente),
        Spacer(1, 2 * mm),
        divisor,
        linha_resumo(titulos),
        divisor,
        Spacer(1, 3 * mm),
    ]

    if titulos:
        conteudo.append(tabela_titulos(titulos))
        conteudo.append(Spacer(1, 3 * mm))
        conteudo.append(par("Valores originais dos títulos, sem juros e multa.", "nota"))
    else:
        conteudo.append(par("Este cliente não tem títulos em atraso.", "valor"))

    documento.build(conteudo, canvasmaker=PaginasNumeradas)
    return saida.getvalue()
