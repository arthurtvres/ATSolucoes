from app.modules.configuracoes import repository

def dias_para_cobrar() -> int:
    return int(repository.ler("dias_para_cobrar", "3"))