"""Porta pública do módulo mensagens: a regra de enviar a cobrança."""

import re
from datetime import date, datetime, timedelta

from app.core.config import settings
from app.modules.clientes import service as clientes
from app.modules.configuracoes import service as configuracoes
from app.modules.mensagens import brevo, conversas, modelos, repository, whatsapp
from app.modules.titulos import service as titulos

ErroEnvio = brevo.ErroEnvio
EMAIL_VALIDO = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class NaoEncontrado(Exception):
    """O cliente não existe."""


class EnvioRecusado(Exception):
    """Não dá para enviar (sem e-mail, sem título...). A mensagem já é para a tela."""


def _primeiro_email_valido(texto):
    """O cadastro às vezes tem dois e-mails juntos ("a@x.com; b@y.com"): pega o primeiro válido."""
    for parte in re.split(r"[;,\s]+", (texto or "").strip().lower()):
        if EMAIL_VALIDO.match(parte):
            return parte
    return None


def status():
    """Como o envio está configurado agora (para a tela avisar se é teste)."""
    return {
        "modo_teste": settings.email_modo_teste,
        "destino_teste": settings.email_destino_teste if settings.email_modo_teste else None,
        "remetente": settings.email_remetente,
        "chave_configurada": bool(settings.brevo_api_key),
        "dias_entre_cobrancas": configuracoes.dias_entre_cobrancas(),
        "whatsapp": {
            "modo_teste": settings.whatsapp_modo_teste,
            "destino_teste": settings.whatsapp_destino_teste if settings.whatsapp_modo_teste else None,
            "configurado": bool(settings.whatsapp_token and settings.whatsapp_numero_id),
        },
    }


def ultimos_envios() -> dict:
    """{"email": {cliente_id: {data_hora, entrega, detalhe}}, "whatsapp": {...}}: a última
    cobrança de cada cliente em cada canal. Teste e envio real são contados separados."""
    return {
        "email": repository.ultimos_envios(settings.email_modo_teste, "email"),
        "whatsapp": repository.ultimos_envios(settings.whatsapp_modo_teste, "whatsapp"),
    }


def atualizar_entregas(dias: int = 30) -> dict:
    """Pergunta ao Brevo se os e-mails pendentes (dos últimos X dias) chegaram.

    Só consulta os que ainda não têm resposta, então é leve. Se o Brevo não responder
    para algum e-mail, ele continua pendente e é consultado de novo na próxima vez.
    """
    desde = datetime.now() - timedelta(days=dias)
    pendentes = repository.aguardando_confirmacao(desde)
    atualizados = 0
    for envio in pendentes:
        try:
            entrega, quando, detalhe = brevo.situacao_entrega(envio["id_externo"])
        except Exception:  # sem internet, Brevo fora do ar...: tenta de novo da próxima vez
            continue
        if entrega != "pendente":
            repository.gravar_entrega(envio["id"], entrega, quando, detalhe)
            atualizados += 1
    return {"consultados": len(pendentes), "atualizados": atualizados}


def _conferir_intervalo(cliente_id: int, modo_teste: bool, canal: str = "email"):
    """Trava: não cobra o mesmo cliente de novo (no mesmo canal) antes do intervalo configurado."""
    intervalo = configuracoes.dias_entre_cobrancas()
    ultimo = repository.ultimos_envios(modo_teste, canal).get(cliente_id)
    if not intervalo or not ultimo:
        return
    cobrado_em = ultimo["data_hora"]
    liberado_em = cobrado_em.date() + timedelta(days=intervalo)
    if date.today() < liberado_em:
        raise EnvioRecusado(
            f"Este cliente já foi cobrado em {cobrado_em:%d/%m/%Y}. "
            f"A próxima cobrança fica liberada em {liberado_em:%d/%m/%Y} "
            f"(intervalo de {intervalo} dias, aba Configuração)."
        )


def preparar_email(cliente_id: int, empresa_id: int | None = None):
    """Monta o e-mail sem enviar. Usado pela prévia e pelo envio."""
    cliente = clientes.buscar_cliente(cliente_id)
    if cliente is None:
        raise NaoEncontrado("Cliente não encontrado.")

    if cliente_id in configuracoes.ids_clientes_bloqueados():
        raise EnvioRecusado("A cobrança está desligada para este cliente (aba Configuração).")

    lista = titulos.listar_em_atraso(cliente_id=cliente_id, empresa_id=empresa_id)
    if not lista:
        raise EnvioRecusado("Este cliente não tem títulos em atraso para cobrar.")

    email_do_cliente = _primeiro_email_valido(cliente["email"])
    if email_do_cliente is None:
        raise EnvioRecusado("Este cliente não tem um e-mail válido cadastrado no ERP.")

    modo_teste = settings.email_modo_teste
    assunto, html, texto = modelos.cobranca(cliente, lista, email_do_cliente, modo_teste)
    return {
        "cliente": cliente,
        "titulos": lista,
        "email_do_cliente": email_do_cliente,
        "destino": settings.email_destino_teste if modo_teste else email_do_cliente,
        "modo_teste": modo_teste,
        "assunto": assunto,
        "html": html,
        "texto": texto,
    }


def previa(cliente_id: int, empresa_id: int | None = None):
    e = preparar_email(cliente_id, empresa_id)
    return {k: e[k] for k in ("destino", "email_do_cliente", "modo_teste", "assunto", "texto", "html")}


def enviar_email_cobranca(cliente_id: int, empresa_id: int | None = None, usuario: dict | None = None):
    """Envia a cobrança por e-mail e registra o resultado (dando certo ou não)."""
    e = preparar_email(cliente_id, empresa_id)
    _conferir_intervalo(cliente_id, e["modo_teste"], "email")
    cliente = e["cliente"]
    total = float(sum(t["valor"] for t in e["titulos"]))

    registro = {
        "data_hora": datetime.now().replace(microsecond=0),
        "canal": "email",
        "cliente_id": cliente_id,
        "codigo_cliente": cliente["codigo"],
        "cliente": cliente["nome"],
        "empresa_id": empresa_id,
        "destino": e["destino"],
        "destino_real": e["email_do_cliente"],
        "modo_teste": bool(e["modo_teste"]),
        "qtd_titulos": len(e["titulos"]),
        "total": total,
        "usuario_id": usuario["id"] if usuario else None,
        "usuario_nome": usuario["nome"] if usuario else None,
    }

    try:
        id_externo = brevo.enviar(e["destino"], cliente["nome"], e["assunto"], e["html"], e["texto"])
    except ErroEnvio as erro:
        repository.registrar({**registro, "status": "erro", "erro": f"{erro} | {erro.detalhe}"})
        raise

    repository.registrar(
        {**registro, "status": "enviado", "id_externo": id_externo, "entrega": "pendente"},
        e["titulos"],
    )
    return {
        "status": "enviado",
        "modo_teste": e["modo_teste"],
        "destino": e["destino"],
        "email_do_cliente": e["email_do_cliente"],
        "qtd_titulos": len(e["titulos"]),
        "total": total,
    }


# ---------- WhatsApp ----------
def _cliente_e_titulos(cliente_id: int, empresa_id: int | None):
    """Conferências comuns a qualquer canal. Devolve (cliente, títulos)."""
    cliente = clientes.buscar_cliente(cliente_id)
    if cliente is None:
        raise NaoEncontrado("Cliente não encontrado.")
    if cliente_id in configuracoes.ids_clientes_bloqueados():
        raise EnvioRecusado("A cobrança está desligada para este cliente (aba Configuração).")
    lista = titulos.listar_em_atraso(cliente_id=cliente_id, empresa_id=empresa_id)
    if not lista:
        raise EnvioRecusado("Este cliente não tem títulos em atraso para cobrar.")
    return cliente, lista


def preparar_whatsapp(cliente_id: int, empresa_id: int | None = None):
    """Monta a mensagem de WhatsApp sem enviar. Usado pela prévia e pelo envio."""
    cliente, lista = _cliente_e_titulos(cliente_id, empresa_id)
    numero_do_cliente = lista[0].get("whatsapp")
    if not numero_do_cliente:
        raise EnvioRecusado("Este cliente não tem um celular válido cadastrado no ERP.")

    modo_teste = settings.whatsapp_modo_teste
    if modo_teste and not settings.whatsapp_destino_teste:
        raise EnvioRecusado("Modo teste ligado, mas falta WHATSAPP_DESTINO_TESTE no .env.")
    parametros, texto = modelos.whatsapp_cobranca(cliente, lista)
    return {
        "cliente": cliente,
        "titulos": lista,
        "numero_do_cliente": numero_do_cliente,
        "destino": settings.whatsapp_destino_teste if modo_teste else numero_do_cliente,
        "modo_teste": modo_teste,
        "parametros": parametros,
        "texto": texto,
    }


def previa_whatsapp(cliente_id: int, empresa_id: int | None = None):
    w = preparar_whatsapp(cliente_id, empresa_id)
    return {k: w[k] for k in ("destino", "numero_do_cliente", "modo_teste", "texto")}


def enviar_whatsapp_cobranca(cliente_id: int, empresa_id: int | None = None, usuario: dict | None = None):
    """Envia a cobrança pelo WhatsApp (modelo aprovado) e registra o resultado."""
    w = preparar_whatsapp(cliente_id, empresa_id)
    _conferir_intervalo(cliente_id, w["modo_teste"], "whatsapp")
    cliente = w["cliente"]
    total = float(sum(t["valor"] for t in w["titulos"]))

    registro = {
        "data_hora": datetime.now().replace(microsecond=0),
        "canal": "whatsapp",
        "cliente_id": cliente_id,
        "codigo_cliente": cliente["codigo"],
        "cliente": cliente["nome"],
        "empresa_id": empresa_id,
        "destino": w["destino"],
        "destino_real": w["numero_do_cliente"],
        "modo_teste": bool(w["modo_teste"]),
        "qtd_titulos": len(w["titulos"]),
        "total": total,
        "usuario_id": usuario["id"] if usuario else None,
        "usuario_nome": usuario["nome"] if usuario else None,
    }

    try:
        id_externo = whatsapp.enviar_modelo(
            w["destino"],
            settings.whatsapp_modelo_cobranca,
            settings.whatsapp_modelo_idioma,
            w["parametros"],
        )
    except ErroEnvio as erro:
        repository.registrar({**registro, "status": "erro", "erro": f"{erro} | {erro.detalhe}"})
        raise

    envio_id = repository.registrar(
        {**registro, "status": "enviado", "id_externo": id_externo, "entrega": "pendente"},
        w["titulos"],
    )
    # aparece também na tela de conversas
    conversas.registrar_saida(
        w["destino"], id_externo, "cobranca", w["texto"], cliente_id,
        usuario["nome"] if usuario else None, envio_id,
        cliente_nome=cliente["nome"], cliente_codigo=cliente["codigo"],
    )
    return {
        "status": "enviado",
        "modo_teste": w["modo_teste"],
        "destino": w["destino"],
        "numero_do_cliente": w["numero_do_cliente"],
        "qtd_titulos": len(w["titulos"]),
        "total": total,
    }


def buscar_envios(pagina: int = 1, por_pagina: int = 20, **filtros):
    """Histórico de envios com filtros (período, cliente, situação, real/teste, busca)."""
    itens, total = repository.buscar_envios(pagina, por_pagina, **filtros)
    return {"itens": itens, "total": total, "pagina": pagina, "por_pagina": por_pagina}


# ---------- métricas: a cobrança está funcionando? ----------
def metricas(cliente_id: int | None = None):
    """Dos títulos cobrados DE VERDADE (fora do modo teste), quantos foram pagos depois.

    Um título conta como "pago depois da cobrança" quando a data de quitação no ERP
    é igual ou posterior ao primeiro e-mail que levou esse título.
    Com cliente_id, as métricas são só daquele cliente.
    """
    linhas = repository.titulos_cobrados_de_verdade(cliente_id)

    # junta os envios de cada título: {título: {"valor": ..., "cliente_id": ..., "envios": [datas]}}
    por_titulo = {}
    clientes_info = {}  # {cliente_id: {"codigo", "cliente", "envios": {ids}}}
    for linha in linhas:
        item = por_titulo.setdefault(
            linha["titulo"], {"valor": linha["valor"], "cliente_id": linha["cliente_id"], "envios": []}
        )
        item["envios"].append(linha["data_hora"].date())
        info = clientes_info.setdefault(
            linha["cliente_id"],
            {"codigo": linha["codigo_cliente"], "cliente": linha["cliente"], "envios": set()},
        )
        info["envios"].add(linha["envio_id"])

    quitacoes = titulos.quitacao_dos_titulos(list(por_titulo))

    pagos = []  # (valor, dias até pagar, quantos e-mails foram até pagar)
    por_cliente = {
        cid: {"codigo": i["codigo"], "cliente": i["cliente"], "emails_enviados": len(i["envios"]),
              "titulos_cobrados": 0, "titulos_pagos": 0, "valor_recuperado": 0.0}
        for cid, i in clientes_info.items()
    }
    for titulo, item in por_titulo.items():
        resumo = por_cliente[item["cliente_id"]]
        resumo["titulos_cobrados"] += 1
        quitado_em = quitacoes.get(titulo)
        primeiro_envio = min(item["envios"])
        if quitado_em and quitado_em >= primeiro_envio:
            emails = sum(1 for d in item["envios"] if d <= quitado_em)
            pagos.append((item["valor"], (quitado_em - primeiro_envio).days, emails))
            resumo["titulos_pagos"] += 1
            resumo["valor_recuperado"] = round(resumo["valor_recuperado"] + item["valor"], 2)

    cobrados = len(por_titulo)
    qtd_pagos = len(pagos)

    def faixa(rotulo, condicao):
        n = sum(1 for _, _, emails in pagos if condicao(emails))
        return {"emails": rotulo, "titulos": n, "percentual": round(100 * n / qtd_pagos, 1) if qtd_pagos else 0}

    return {
        "emails_enviados": repository.contar_envios_reais(cliente_id),
        "titulos_cobrados": cobrados,
        "valor_cobrado": round(sum(i["valor"] for i in por_titulo.values()), 2),
        "titulos_pagos": qtd_pagos,
        "valor_recuperado": round(sum(v for v, _, _ in pagos), 2),
        "taxa_pagamento": round(100 * qtd_pagos / cobrados, 1) if cobrados else 0,
        "dias_medios_ate_pagar": round(sum(d for _, d, _ in pagos) / qtd_pagos, 1) if qtd_pagos else None,
        "por_quantidade_de_emails": [
            faixa("1 e-mail", lambda n: n == 1),
            faixa("2 e-mails", lambda n: n == 2),
            faixa("3 ou mais", lambda n: n >= 3),
        ],
        # Por cliente: "enviamos X e-mails, ele quitou Y títulos". Quem mais pagou primeiro.
        "por_cliente": sorted(
            por_cliente.values(), key=lambda c: (-c["valor_recuperado"], -c["emails_enviados"])
        ),
    }
