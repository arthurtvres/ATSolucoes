"""Porta pública do módulo configurações."""

from datetime import datetime

from app.modules.clientes import service as clientes
from app.modules.configuracoes import repository


class ClienteNaoEncontrado(Exception):
    """Não existe cliente com esse código no ERP."""


# ---------- dias para cobrar ----------
def dias_para_cobrar() -> int:
    return int(repository.ler("dias_para_cobrar", "3"))


def gravar_dias_para_cobrar(dias: int) -> int:
    repository.gravar("dias_para_cobrar", dias)
    return dias


# ---------- intervalo entre cobranças do mesmo cliente ----------
def dias_entre_cobrancas() -> int:
    """Depois de cobrar um cliente, quantos dias esperar para cobrar de novo. 0 = sem trava."""
    return int(repository.ler("dias_entre_cobrancas", "7"))


def gravar_dias_entre_cobrancas(dias: int) -> int:
    repository.gravar("dias_entre_cobrancas", dias)
    return dias


# ---------- clientes que não recebem cobrança ----------
def clientes_bloqueados():
    return repository.listar_bloqueados()


def ids_clientes_bloqueados() -> set[int]:
    """Usado pelos módulos títulos e mensagens para deixar esses clientes de fora."""
    return repository.ids_bloqueados()


def bloquear_cliente(codigo: int, motivo: str = ""):
    cliente = clientes.buscar_por_codigo(codigo)
    if cliente is None:
        raise ClienteNaoEncontrado(f"Não existe cliente com o código {codigo} no ERP.")
    repository.bloquear(
        cliente_id=cliente["cliente_id"],
        codigo=cliente["codigo"],
        nome=cliente["nome"],
        motivo=motivo.strip(),
        data_hora=datetime.now().isoformat(timespec="seconds"),
    )
    return {"cliente_id": cliente["cliente_id"], "codigo": cliente["codigo"], "nome": cliente["nome"]}


def desbloquear_cliente(cliente_id: int):
    repository.desbloquear(cliente_id)
