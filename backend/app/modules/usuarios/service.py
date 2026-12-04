"""Login: confere e-mail e senha (bcrypt) e emite o "crachá" (token) da sessão.

Porta pública do módulo: outros módulos só usam o que está aqui.
"""

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.core.config import settings
from app.modules.usuarios import repository

MAX_TENTATIVAS = 5
ESPERA_TRAVADO = timedelta(minutes=5)
TAMANHO_MINIMO_SENHA = 8
# Hash qualquer, usado quando o e-mail não existe: assim a resposta demora o mesmo tempo
# e ninguém descobre quais e-mails estão cadastrados medindo a demora.
_HASH_FALSO = bcrypt.hashpw(b"senha-que-nao-existe", bcrypt.gensalt())


class LoginRecusado(Exception):
    pass


class SessaoInvalida(Exception):
    pass


class DadosInvalidos(Exception):
    pass


def _agora():
    return datetime.now().replace(microsecond=0)


def gerar_hash(senha: str) -> str:
    return bcrypt.hashpw(senha.encode(), bcrypt.gensalt()).decode()


def _senha_confere(senha: str, senha_hash: str) -> bool:
    return bcrypt.checkpw(senha.encode(), senha_hash.encode())


def _normalizar_email(email: str) -> str:
    return email.strip().lower()


def validar_senha(senha: str):
    if len(senha) < TAMANHO_MINIMO_SENHA:
        raise DadosInvalidos(f"A senha precisa ter pelo menos {TAMANHO_MINIMO_SENHA} caracteres.")
    if len(senha.encode()) > 72:  # limite do bcrypt
        raise DadosInvalidos("A senha pode ter no máximo 72 caracteres.")


def entrar(email: str, senha: str) -> tuple[dict, str]:
    """Confere e-mail e senha. Devolve (usuário, token). Senha errada -> LoginRecusado."""
    usuario = repository.buscar_por_email(_normalizar_email(email))
    if usuario is None:
        _senha_confere(senha, _HASH_FALSO.decode())  # mesmo tempo de resposta
        raise LoginRecusado("E-mail ou senha incorretos.")

    agora = _agora()
    if usuario["travado_ate"] and usuario["travado_ate"] > agora:
        minutos = max(1, round((usuario["travado_ate"] - agora).total_seconds() / 60))
        raise LoginRecusado(
            f"Muitas tentativas com a senha errada. Espere {minutos} minuto(s) e tente de novo."
        )

    if not _senha_confere(senha, usuario["senha_hash"]):
        tentativas = usuario["tentativas_erradas"] + 1
        travado_ate = agora + ESPERA_TRAVADO if tentativas >= MAX_TENTATIVAS else None
        repository.registrar_erro(usuario["id"], 0 if travado_ate else tentativas, travado_ate)
        if travado_ate:
            raise LoginRecusado(
                "Muitas tentativas com a senha errada. Espere 5 minutos e tente de novo."
            )
        raise LoginRecusado("E-mail ou senha incorretos.")

    if not usuario["ativo"]:
        raise LoginRecusado("Este usuário está desativado. Fale com o responsável pelo sistema.")

    repository.registrar_acesso(usuario["id"], agora)
    publico = {"id": usuario["id"], "nome": usuario["nome"], "email": usuario["email"]}
    return publico, _gerar_token(usuario["id"])


def _gerar_token(usuario_id: int) -> str:
    agora = datetime.now(timezone.utc)
    dados = {"sub": str(usuario_id), "iat": agora, "exp": agora + timedelta(hours=settings.sessao_horas)}
    return jwt.encode(dados, settings.sessao_chave, algorithm="HS256")


def usuario_do_token(token: str | None) -> dict:
    """Lê o token e devolve o usuário. Token ausente, vencido ou adulterado -> SessaoInvalida."""
    if not token:
        raise SessaoInvalida("Entre com seu e-mail e senha.")
    try:
        dados = jwt.decode(token, settings.sessao_chave, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise SessaoInvalida("Sua sessão expirou. Entre de novo.") from None
    except jwt.InvalidTokenError:
        raise SessaoInvalida("Entre com seu e-mail e senha.") from None
    usuario = repository.buscar_por_id(int(dados["sub"]))
    if usuario is None or not usuario["ativo"]:
        raise SessaoInvalida("Usuário não encontrado ou desativado.")
    return {"id": usuario["id"], "nome": usuario["nome"], "email": usuario["email"]}


def criar_usuario(nome: str, email: str, senha: str) -> int:
    nome, email = nome.strip(), _normalizar_email(email)
    if not nome:
        raise DadosInvalidos("Informe o nome.")
    if "@" not in email or "." not in email.split("@")[-1]:
        raise DadosInvalidos("E-mail inválido.")
    validar_senha(senha)
    if repository.buscar_por_email(email):
        raise DadosInvalidos("Já existe um usuário com esse e-mail.")
    return repository.criar(nome, email, gerar_hash(senha))


def redefinir_senha(email: str, senha: str):
    usuario = repository.buscar_por_email(_normalizar_email(email))
    if usuario is None:
        raise DadosInvalidos("Não existe usuário com esse e-mail.")
    validar_senha(senha)
    repository.trocar_senha(usuario["id"], gerar_hash(senha))
