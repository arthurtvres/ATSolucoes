from fastapi import APIRouter, HTTPException, Response

from app.modules.relatorios import service

router = APIRouter(prefix="/relatorios", tags=["Relatórios"])


@router.get("/clientes/{cliente_id}/titulos-em-atraso.pdf")
def pdf_titulos_em_atraso(cliente_id: int, empresa_id: int | None = None):
    resultado = service.pdf_titulos_em_atraso(cliente_id, empresa_id)
    if resultado is None:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")

    conteudo, codigo = resultado
    return Response(
        content=conteudo,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="titulos-em-atraso-{codigo}.pdf"'},
    )
