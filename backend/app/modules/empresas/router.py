from fastapi import APIRouter

from app.modules.empresas import repository

router = APIRouter(prefix="/empresas", tags=["Empresas"])


@router.get("")
def listar_empresas():
    return repository.listar_empresas()
