from fastapi import APIRouter

from app.modules.empresas import service

router = APIRouter(prefix="/empresas", tags=["Empresas"])


@router.get("")
def listar_empresas():
    return service.listar_empresas()
