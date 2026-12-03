"""Porta pública do módulo títulos: a regra de "quem está em atraso".

Outros módulos (relatórios, mensagens) pegam os títulos SEMPRE por aqui,
nunca pelo repository. Assim a regra fica num lugar só.
"""

from app.modules.clientes import service as clientes
from app.modules.configuracoes import service as configuracoes
from app.modules.titulos import repository

DIAS_MAX_PADRAO = 365
SEM_LIMITE = 100000


def _limpar(titulo):
    """Troca os 4 telefones pelo melhor WhatsApp e padroniza o e-mail."""
    telefones = [titulo.pop(f"telefone{i}") for i in range(1, 5)]
    titulo["whatsapp"] = clientes.melhor_whatsapp(telefones)
    titulo["email"] = (titulo["email"] or "").strip().lower() or None
    return titulo


def listar_em_atraso(
    dias_max: int = DIAS_MAX_PADRAO,
    limite: int = SEM_LIMITE,
    cliente_id: int | None = None,
    empresa_id: int | None = None,
):
    """Títulos vencidos e não pagos, respeitando os "dias para cobrar" configurados.

    cliente_id e empresa_id são opcionais: sem eles, traz de todos.
    Clientes bloqueados na Configuração ficam de fora (não aparecem nem somam nos totais).
    """
    linhas = repository.listar_titulos_em_atraso(
        configuracoes.dias_para_cobrar(), dias_max, limite, cliente_id, empresa_id
    )
    bloqueados = configuracoes.ids_clientes_bloqueados()
    return [_limpar(t) for t in linhas if t["cliente_id"] not in bloqueados]


def quitacao_dos_titulos(ids: list[int]) -> dict:
    """{título: data em que foi pago, ou None se ainda está em aberto}. Usado pelas métricas."""
    return {linha["titulo"]: linha["quitado_em"] for linha in repository.situacao(list(ids))}
