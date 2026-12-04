"""Conversas do WhatsApp: o que a Meta avisa pelo webhook (mensagens que chegam e status das que saíram).

Faz parte do módulo mensagens. A Meta manda um "pacote" (JSON) e aqui ele vira registros no banco.
"""

from datetime import datetime, timedelta, timezone

from app.core.config import settings
from app.modules.mensagens import conversas_repository as repo
from app.modules.mensagens import repository as envios
from app.modules.mensagens import whatsapp
from app.modules.clientes import service as clientes
from app.modules.titulos import service as titulos

JANELA = timedelta(hours=24)  # regra do WhatsApp: resposta livre só até 24h depois da última mensagem do cliente


class ConversaRecusada(Exception):
    """Não dá para fazer isso nesta conversa. A mensagem já é para a tela."""

# status da Meta -> nosso status da mensagem
STATUS = {"sent": "enviado", "delivered": "entregue", "read": "lido", "failed": "falhou"}
# nosso status -> bolinha da cobrança (mesma régua do e-mail)
ENTREGA = {
    "entregue": ("entregue", "Entregue no WhatsApp do cliente."),
    "lido": ("aberto", "O cliente leu a mensagem."),
}

# Tipo da Meta -> nosso tipo. O texto guardado é só a legenda; a tela mostra o arquivo.
TIPOS_MIDIA = {
    "image": "imagem", "document": "documento", "audio": "audio",
    "video": "video", "sticker": "figurinha",
}

# Arquivos que dá para enviar pela tela: tipo -> (tipo na Meta, tamanho máximo em MB)
ENVIAVEIS = {
    "image/jpeg": ("image", 5),
    "image/png": ("image", 5),
    "application/pdf": ("document", 16),
}


def _numero(wa_id: str) -> str:
    """A Meta às vezes manda celular do Brasil SEM o 9 (559981590159). Guardamos sempre COM o 9
    (5599981590159), igual ao ERP; senão a mesma pessoa viraria duas conversas."""
    return clientes.normalizar_celular(wa_id) or wa_id


def _hora_local(timestamp: str) -> datetime:
    """A Meta manda segundos desde 1970 (UTC). Guardamos no horário local, como o resto do sistema."""
    return datetime.fromtimestamp(int(timestamp)).replace(microsecond=0)


def _conteudo(m: dict) -> tuple[str, str | None, str | None, str | None]:
    """(tipo, texto, midia_id, midia_nome) de uma mensagem recebida."""
    tipo = m.get("type")
    if tipo == "text":
        return "texto", m["text"]["body"], None, None
    if tipo == "button":  # cliente tocou num botão de resposta rápida
        return "texto", m["button"].get("text"), None, None
    if tipo in TIPOS_MIDIA:
        dados = m.get(tipo) or {}
        return TIPOS_MIDIA[tipo], dados.get("caption"), dados.get("id"), dados.get("filename")
    if tipo == "location":
        local = m.get("location") or {}
        return "localizacao", local.get("name") or local.get("address") or "Localização", None, None
    if tipo == "contacts":
        return "contato", "Contato compartilhado", None, None
    return "outro", f"Mensagem do tipo '{tipo}' (ainda não aparece aqui)", None, None


def _mensagem_recebida(m: dict, nomes: dict):
    telefone = _numero(m["from"])
    tipo, texto, midia_id, midia_nome = _conteudo(m)
    quando = _hora_local(m["timestamp"])
    repo.guardar_mensagem(
        {
            "wamid": m["id"], "telefone": telefone, "direcao": "entrada", "tipo": tipo,
            "texto": texto, "midia_id": midia_id, "midia_nome": midia_nome, "data_hora": quando,
        },
        {"telefone": telefone, "nome_perfil": nomes.get(telefone), "ultima_entrada": quando},
    )


def _status(s: dict):
    status = STATUS.get(s.get("status"))
    if status is None:
        return
    erro = None
    if status == "falhou":
        e = (s.get("errors") or [{}])[0]
        erro = e.get("error_data", {}).get("details") or e.get("title") or "O WhatsApp não entregou."
    repo.atualizar_status(s["id"], status, erro)

    # Se a mensagem é uma cobrança, a bolinha da lista também muda.
    quando = datetime.fromtimestamp(int(s["timestamp"]), tz=timezone.utc)
    if status == "falhou":
        envios.gravar_entrega_por_id_externo(s["id"], "falhou", quando, erro)
    elif status in ENTREGA:
        entrega, detalhe = ENTREGA[status]
        envios.gravar_entrega_por_id_externo(s["id"], entrega, quando, detalhe)


def processar_aviso(pacote: dict) -> int:
    """Lê o pacote do webhook. Devolve quantas coisas (mensagens + status) foram tratadas."""
    tratados = 0
    for entrada in pacote.get("entry", []):
        for mudanca in entrada.get("changes", []):
            if mudanca.get("field") != "messages":
                continue
            valor = mudanca.get("value", {})
            # Só o NOSSO número (a mesma conta pode ter outros).
            if valor.get("metadata", {}).get("phone_number_id") != settings.whatsapp_numero_id:
                continue
            nomes = {_numero(c["wa_id"]): c.get("profile", {}).get("name") for c in valor.get("contacts", [])}
            for m in valor.get("messages", []):
                _mensagem_recebida(m, nomes)
                tratados += 1
            for s in valor.get("statuses", []):
                _status(s)
                tratados += 1
    return tratados


def registrar_saida(telefone: str, wamid: str, tipo: str, texto: str | None, cliente_id: int | None = None,
                    usuario_nome: str | None = None, envio_id: int | None = None,
                    cliente_nome: str | None = None, cliente_codigo: int | None = None,
                    midia_id: str | None = None, midia_nome: str | None = None):
    """Guarda na conversa uma mensagem que a empresa mandou (cobrança, resposta ou arquivo)."""
    repo.guardar_mensagem(
        {
            "wamid": wamid, "telefone": telefone, "direcao": "saida", "tipo": tipo, "texto": texto,
            "midia_id": midia_id, "midia_nome": midia_nome,
            "status": "enviado", "data_hora": datetime.now().replace(microsecond=0),
            "usuario_nome": usuario_nome, "envio_id": envio_id,
        },
        {"telefone": telefone, "cliente_id": cliente_id, "cliente_nome": cliente_nome,
         "cliente_codigo": cliente_codigo},
    )


# ---------- tela de conversas ----------
def _janela_aberta(ultima_entrada) -> bool:
    return bool(ultima_entrada) and datetime.now() - ultima_entrada < JANELA


def _nome(c) -> str:
    return c["cliente_nome"] or c["nome_perfil"] or c["telefone"]


def listar():
    """Lista de conversas, da mais recente para a mais antiga."""
    return [
        {
            "telefone": c["telefone"],
            "nome": _nome(c),
            "nome_perfil": c["nome_perfil"],
            "cliente_id": c["cliente_id"],
            "codigo": c["cliente_codigo"],
            "nao_lidas": c["nao_lidas"],
            "janela_aberta": _janela_aberta(c["ultima_entrada"]),
            "ultima": {
                "direcao": c["direcao"], "tipo": c["tipo"], "texto": c["texto"], "midia_nome": c["midia_nome"],
                "status": c["status"], "data_hora": c["data_hora"],
            },
        }
        for c in repo.listar_conversas()
    ]


def abrir(telefone: str):
    """Uma conversa: dados do contato, dívida no ERP (se for cliente) e as mensagens."""
    c = repo.contato(telefone)
    if c is None:
        raise ConversaRecusada("Conversa não encontrada.")
    divida = None
    if c["cliente_id"]:
        try:
            lista = titulos.listar_em_atraso(cliente_id=c["cliente_id"])
            divida = {"qtd": len(lista), "total": float(sum(t["valor"] for t in lista))}
        except Exception:  # ERP fora do ar: a conversa abre mesmo assim, só sem a dívida
            divida = None
    return {
        "telefone": telefone,
        "nome": _nome(c),
        "nome_perfil": c["nome_perfil"],
        "cliente_id": c["cliente_id"],
        "codigo": c["cliente_codigo"],
        "janela_aberta": _janela_aberta(c["ultima_entrada"]),
        "divida": divida,
        "mensagens": repo.mensagens_de(telefone),
    }


def marcar_lidas(telefone: str) -> int:
    return repo.marcar_lidas(telefone)


def _pode_escrever(telefone: str):
    """Confere se dá para mandar mensagem livre (texto ou arquivo) para este número."""
    c = repo.contato(telefone)
    if c is None:
        raise ConversaRecusada("Conversa não encontrada.")
    if settings.whatsapp_modo_teste and telefone != settings.whatsapp_destino_teste:
        raise ConversaRecusada("Modo teste ligado: só dá para responder o número de teste.")
    if not _janela_aberta(c["ultima_entrada"]):
        raise ConversaRecusada(
            "Passaram 24h desde a última mensagem do cliente. Pela regra do WhatsApp, "
            "só dá para enviar a mensagem de cobrança."
        )


def responder(telefone: str, texto: str, usuario: dict | None = None):
    """Mensagem livre digitada na tela. Só dentro das 24h."""
    texto = (texto or "").strip()
    if not texto:
        raise ConversaRecusada("Escreva a mensagem antes de enviar.")
    if len(texto) > 4096:
        raise ConversaRecusada("Mensagem muito grande (máximo 4096 letras).")
    _pode_escrever(telefone)
    wamid = whatsapp.enviar_texto(telefone, texto)  # ErroEnvio sobe para a rota
    registrar_saida(telefone, wamid, "texto", texto, usuario_nome=usuario["nome"] if usuario else None)
    return {"ok": True}


def enviar_arquivo(telefone: str, conteudo: bytes, tipo_mime: str, nome: str,
                   legenda: str | None = None, usuario: dict | None = None):
    """Foto (JPG/PNG) ou PDF, com legenda opcional. Só dentro das 24h."""
    if tipo_mime not in ENVIAVEIS:
        raise ConversaRecusada("Só dá para enviar foto (JPG ou PNG) ou PDF.")
    tipo_meta, maximo_mb = ENVIAVEIS[tipo_mime]
    if not conteudo:
        raise ConversaRecusada("O arquivo está vazio.")
    if len(conteudo) > maximo_mb * 1024 * 1024:
        raise ConversaRecusada(f"Arquivo muito grande. O máximo é {maximo_mb} MB.")
    legenda = (legenda or "").strip() or None
    if legenda and len(legenda) > 1024:
        raise ConversaRecusada("Legenda muito grande (máximo 1024 letras).")
    _pode_escrever(telefone)

    midia_id = whatsapp.subir_midia(conteudo, tipo_mime, nome)
    wamid = whatsapp.enviar_midia(telefone, tipo_meta, midia_id, legenda, nome)
    registrar_saida(
        telefone, wamid, TIPOS_MIDIA[tipo_meta], legenda,
        usuario_nome=usuario["nome"] if usuario else None, midia_id=midia_id, midia_nome=nome,
    )
    return {"ok": True}


def baixar_midia(midia_id: str) -> tuple[bytes, str]:
    """Arquivo de uma mensagem desta tela (só os que estão guardados nas conversas)."""
    if not repo.midia_existe(midia_id):
        raise ConversaRecusada("Arquivo não encontrado.")
    return whatsapp.baixar_midia(midia_id)


def cliente_da_conversa(telefone: str) -> int:
    """De qual cliente do ERP é esta conversa (para mandar a cobrança)."""
    c = repo.contato(telefone)
    if c is None or not c["cliente_id"]:
        raise ConversaRecusada(
            "Não sabemos de qual cliente é este número. Envie a cobrança pela tela de Títulos."
        )
    return c["cliente_id"]

