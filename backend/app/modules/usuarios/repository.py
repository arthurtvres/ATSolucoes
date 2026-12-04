"""Usuários do sistema, no banco do sistema (Supabase)."""

from app.core.banco_sistema import conectar_sistema

ESQUEMA = """
CREATE TABLE IF NOT EXISTS usuario (
    id                 SERIAL PRIMARY KEY,
    nome               TEXT NOT NULL,
    email              TEXT NOT NULL UNIQUE,      -- sempre minúsculo
    senha_hash         TEXT NOT NULL,             -- bcrypt; a senha em si nunca é guardada
    ativo              BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em          TIMESTAMP NOT NULL DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo'),
    ultimo_acesso      TIMESTAMP,
    tentativas_erradas INTEGER NOT NULL DEFAULT 0,
    travado_ate        TIMESTAMP                  -- muitas senhas erradas: espera até aqui
);
ALTER TABLE usuario ENABLE ROW LEVEL SECURITY;
"""


def buscar_por_email(email: str):
    with conectar_sistema() as conexao:
        return conexao.execute("SELECT * FROM usuario WHERE email = %s", (email,)).fetchone()


def buscar_por_id(usuario_id: int):
    with conectar_sistema() as conexao:
        return conexao.execute(
            "SELECT id, nome, email, ativo FROM usuario WHERE id = %s", (usuario_id,)
        ).fetchone()


def criar(nome: str, email: str, senha_hash: str) -> int:
    with conectar_sistema() as conexao:
        return conexao.execute(
            "INSERT INTO usuario (nome, email, senha_hash) VALUES (%s, %s, %s) RETURNING id",
            (nome, email, senha_hash),
        ).fetchone()["id"]


def trocar_senha(usuario_id: int, senha_hash: str):
    with conectar_sistema() as conexao:
        conexao.execute(
            "UPDATE usuario SET senha_hash = %s, tentativas_erradas = 0, travado_ate = NULL WHERE id = %s",
            (senha_hash, usuario_id),
        )


def registrar_erro(usuario_id: int, tentativas: int, travado_ate):
    with conectar_sistema() as conexao:
        conexao.execute(
            "UPDATE usuario SET tentativas_erradas = %s, travado_ate = %s WHERE id = %s",
            (tentativas, travado_ate, usuario_id),
        )


def registrar_acesso(usuario_id: int, quando):
    with conectar_sistema() as conexao:
        conexao.execute(
            "UPDATE usuario SET ultimo_acesso = %s, tentativas_erradas = 0, travado_ate = NULL WHERE id = %s",
            (quando, usuario_id),
        )
