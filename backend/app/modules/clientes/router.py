from fastapi import APIRouter

from app.modules.clientes import service

router = APIRouter(prefix="/clientes", tags=["Clientes"])


@router.get("/pesquisa")
def pesquisar(termo: str, limite: int = 50):
    """Ex.: /clientes/pesquisa?termo=23 → clientes com código começando em 23.
    /clientes/pesquisa?termo=auto norte → clientes com esse nome."""
    return service.pesquisar(termo, min(limite, 100))
