from fastapi import APIRouter
from app.modules.titulos import repository
from app.modules.clientes.telefone import melhor_whatsapp
from app.modules.configuracoes import service as configuracoes


router = APIRouter(prefix="/titulos", tags=["Títulos"])

@router.get("/em-atraso")
def listar_em_atraso(dias_max: int = 365, limite: int = 100):
    dias_para_cobrar = configuracoes.dias_para_cobrar()
    titulos = repository.listar_titulos_em_atraso(dias_para_cobrar, dias_max, limite)

    for titulo in titulos:
        telefones = [titulo.pop(f"telefone{i}") for i in range(1, 5)]
        titulo["whatsapp"] = melhor_whatsapp(telefones)
        if titulo["email"]:
            titulo["email"] = (titulo["email"] or "").strip().lower() or None

    return titulos