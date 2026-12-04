"""Porta pública do módulo clientes. Outros módulos usam só o que está aqui."""

from app.modules.clientes import repository
from app.modules.clientes.telefone import melhor_whatsapp, normalizar_celular  # noqa: F401 (porta pública)

__all__ = ["buscar_cliente", "buscar_por_codigo", "pesquisar", "melhor_whatsapp"]


def pesquisar(termo: str, limite: int = 50):
    """Número: códigos que começam com ele (a partir de 1 dígito).
    Texto: nomes que contêm o texto (a partir de 2 letras, para não trazer meio mundo)."""
    termo = termo.strip()
    minimo = 1 if termo.isdigit() else 2
    if len(termo) < minimo:
        return []
    return repository.pesquisar(termo, limite)


def buscar_cliente(cliente_id: int):
    """Dados de cadastro do cliente (nome, documento, endereço, e-mail...) ou None."""
    return repository.buscar_cliente(cliente_id)


def buscar_por_codigo(codigo: int):
    """O mesmo cadastro, buscando pelo código do cliente no ERP. Ou None."""
    return repository.buscar_por_codigo(codigo)
