from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel

from app.core.config import settings
from app.modules.usuarios import service

router = APIRouter(prefix="/auth", tags=["Login"])

COOKIE = "sessao"


class DadosLogin(BaseModel):
    email: str
    senha: str


def usuario_logado(request: Request) -> dict:
    """Trava das rotas: sem sessão válida, responde 401 e a tela volta para o login."""
    try:
        usuario = service.usuario_do_token(request.cookies.get(COOKIE))
    except service.SessaoInvalida as erro:
        raise HTTPException(status_code=401, detail=str(erro)) from None
    request.state.usuario = usuario  # as rotas leem daqui quem está logado
    return usuario


@router.post("/login")
def login(dados: DadosLogin, response: Response):
    try:
        usuario, token = service.entrar(dados.email, dados.senha)
    except service.LoginRecusado as erro:
        raise HTTPException(status_code=401, detail=str(erro)) from None
    response.set_cookie(
        COOKIE,
        token,
        max_age=settings.sessao_horas * 3600,
        httponly=True,          # o JavaScript da página não consegue ler
        secure=settings.sessao_cookie_seguro,
        samesite="lax",
        path="/",
    )
    return usuario


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@router.get("/eu")
def eu(usuario: dict = Depends(usuario_logado)):
    """Quem está logado. A tela chama ao abrir para saber se mostra o login."""
    return usuario
