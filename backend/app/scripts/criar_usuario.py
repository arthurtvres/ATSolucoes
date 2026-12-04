"""Cadastra um usuário do sistema (ou troca a senha de um que já existe).

Uso (dentro da pasta backend, com o .venv ativo):
    python -m app.scripts.criar_usuario              -> novo usuário
    python -m app.scripts.criar_usuario --senha      -> trocar a senha de alguém

A senha é digitada escondida e guardada só como hash bcrypt.
"""

import sys
from getpass import getpass

from app.core.banco_sistema import criar_tabelas, fechar
from app.modules.usuarios import service
from app.modules.usuarios.repository import ESQUEMA


def _pedir_senha() -> str:
    while True:
        senha = getpass(f"Senha (mínimo {service.TAMANHO_MINIMO_SENHA} caracteres, não aparece na tela): ")
        if getpass("Repita a senha: ") != senha:
            print("  As senhas não são iguais. Tente de novo.\n")
            continue
        try:
            service.validar_senha(senha)
            return senha
        except service.DadosInvalidos as erro:
            print(f"  {erro}\n")


def main():
    criar_tabelas(ESQUEMA)
    if "--senha" in sys.argv:
        print("== Trocar senha ==")
        email = input("E-mail do usuário: ")
        service.redefinir_senha(email, _pedir_senha())
        print("\nSenha trocada.")
        return

    print("== Novo usuário ==")
    nome = input("Nome: ")
    email = input("E-mail (é o login): ")
    usuario_id = service.criar_usuario(nome, email, _pedir_senha())
    print(f"\nUsuário criado (nº {usuario_id}). Já pode entrar no sistema.")


if __name__ == "__main__":
    try:
        main()
    except service.DadosInvalidos as erro:
        print(f"\nNão foi possível: {erro}")
        sys.exit(1)
    except KeyboardInterrupt:
        print("\nCancelado.")
    finally:
        fechar()
