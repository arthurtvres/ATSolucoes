from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.banco_sistema import criar_tabelas, fechar
from app.core.database import conectar
from app.modules.configuracoes.repository import ESQUEMA as ESQUEMA_CONFIGURACOES
from app.modules.mensagens.repository import ESQUEMA as ESQUEMA_MENSAGENS
from app.modules.mensagens.conversas_repository import ESQUEMA as ESQUEMA_CONVERSAS
from app.modules.mensagens.webhook import router as webhook_router
from app.modules.usuarios.repository import ESQUEMA as ESQUEMA_USUARIOS
from app.modules.usuarios.router import router as login_router, usuario_logado
from app.modules.titulos.router import router as titulos_router
from app.modules.configuracoes.router import router as configuracoes_router
from app.modules.clientes.router import router as clientes_router
from app.modules.empresas.router import router as empresas_router
from app.modules.mensagens.router import router as mensagens_router
from app.modules.relatorios.router import router as relatorios_router

@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    # Ao subir: cria no banco do sistema as tabelas que ainda não existem.
    criar_tabelas(ESQUEMA_USUARIOS, ESQUEMA_CONFIGURACOES, ESQUEMA_MENSAGENS, ESQUEMA_CONVERSAS)
    yield
    fechar()  # ao desligar: fecha as conexões


app = FastAPI(title="Módulo de Cobrança", lifespan=ciclo_de_vida)
# Todas as rotas do sistema exigem login. Só o /auth (entrar/sair), o /saude e o webhook
# do WhatsApp (assinado pela Meta) ficam abertos.
protegido = [Depends(usuario_logado)]
app.include_router(login_router)
app.include_router(webhook_router)  # aberto: quem chama é a Meta (confere a assinatura)
for r in (titulos_router, configuracoes_router, relatorios_router, empresas_router,
          mensagens_router, clientes_router):
    app.include_router(r, dependencies=protegido)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "PUT", "POST", "DELETE"],
    allow_credentials=True,  # deixa o navegador mandar o cookie da sessão
    allow_headers=["*"],
)

@app.get("/saude")
def saude():
    """Rota de teste: serve só para confirmar que o backend está de pé."""
    return {"status": "ok"}


@app.get("/saude/banco", dependencies=protegido)
def saude_banco():
    """Testa a conexão com o banco de dados e conta quantos clientes existes"""
    with conectar() as conexao:
        linha = conexao.execute("SELECT COUNT(*) AS total FROM dados.cliente").fetchone()
    return {"status": "ok", "total_clientes": linha["total"]}

