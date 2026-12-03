"""Porta pública do módulo empresas. Outros módulos usam só o que está aqui."""

from app.modules.empresas import repository


def listar_empresas():
    return repository.listar_empresas()


def buscar_empresa(empresa_id: int):
    return repository.buscar_empresa(empresa_id)
