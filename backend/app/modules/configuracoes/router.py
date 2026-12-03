from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.modules.configuracoes import service

router = APIRouter(prefix="/configuracoes", tags=["Configurações"])


class DiasParaCobrar(BaseModel):
    dias: int = Field(ge=1, le=365)


class DiasEntreCobrancas(BaseModel):
    dias: int = Field(ge=0, le=90)  # 0 = sem trava


class Bloqueio(BaseModel):
    codigo: int = Field(gt=0)
    motivo: str = Field(default="", max_length=200)


@router.get("/dias-para-cobrar")
def ler_dias_para_cobrar():
    return {"dias": service.dias_para_cobrar()}


@router.put("/dias-para-cobrar")
def gravar_dias_para_cobrar(corpo: DiasParaCobrar):
    return {"dias": service.gravar_dias_para_cobrar(corpo.dias)}


@router.get("/dias-entre-cobrancas")
def ler_dias_entre_cobrancas():
    return {"dias": service.dias_entre_cobrancas()}


@router.put("/dias-entre-cobrancas")
def gravar_dias_entre_cobrancas(corpo: DiasEntreCobrancas):
    return {"dias": service.gravar_dias_entre_cobrancas(corpo.dias)}


# ---------- clientes que não recebem cobrança ----------
@router.get("/clientes-bloqueados")
def listar_clientes_bloqueados():
    return service.clientes_bloqueados()


@router.post("/clientes-bloqueados")
def bloquear_cliente(corpo: Bloqueio):
    try:
        return service.bloquear_cliente(corpo.codigo, corpo.motivo)
    except service.ClienteNaoEncontrado as erro:
        raise HTTPException(status_code=404, detail=str(erro)) from None


@router.delete("/clientes-bloqueados/{cliente_id}")
def desbloquear_cliente(cliente_id: int):
    service.desbloquear_cliente(cliente_id)
    return {"ok": True}
