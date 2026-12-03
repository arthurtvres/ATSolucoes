from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import conectar
from app.modules.titulos.router import router as titulos_router
from app.modules.configuracoes.router import router as configuracoes_router
from app.modules.clientes.router import router as clientes_router
from app.modules.empresas.router import router as empresas_router
from app.modules.mensagens.router import router as mensagens_router
from app.modules.relatorios.router import router as relatorios_router

app = FastAPI(title="Módulo de Cobrança")
app.include_router(titulos_router)
app.include_router(configuracoes_router)
app.include_router(relatorios_router)
app.include_router(empresas_router)
app.include_router(mensagens_router)
app.include_router(clientes_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "PUT", "POST", "DELETE"],
    allow_headers=["*"],
)

@app.get("/saude")
def saude():
    """Rota de teste: serve só para confirmar que o backend está de pé."""
    return {"status": "ok"}


@app.get("/saude/banco")
def saude_banco():
    """Testa a conexão com o banco de dados e conta quantos clientes existes"""
    with conectar() as conexao:
        linha = conexao.execute("SELECT COUNT(*) AS total FROM dados.cliente").fetchone()
    return {"status": "ok", "total_clientes": linha["total"]}

