from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.modules.configuracoes import repository

router = APIRouter(prefix="/configuracoes", tags=["Configurações"])


class DiasParaCobrar(BaseModel):
    dias: int = Field(ge=1, le=365)


@router.get("/dias-para-cobrar")
def ler_dias_para_cobrar():
    return {"dias": int(repository.ler("dias_para_cobrar", "3"))}


@router.put("/dias-para-cobrar")
def gravar_dias_para_cobrar(corpo: DiasParaCobrar):
    repository.gravar("dias_para_cobrar", corpo.dias)
    return {"dias": corpo.dias}