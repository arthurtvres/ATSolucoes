from fastapi import APIRouter

from app.modules.titulos import service

router = APIRouter(prefix="/titulos", tags=["Títulos"])


@router.get("/em-atraso")
def listar_em_atraso(dias_max: int = 365, limite: int = 100):
    return service.listar_em_atraso(dias_max, limite)
