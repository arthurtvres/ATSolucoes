import re

def somente_digitos(texto):
    return re.sub(r"\D", "", texto or "")

def normalizar_celular(texto):
    """Devolve o celular com DDI (ex.: 5599984180806), ou None se não for celular."""
    numero = somente_digitos(texto).lstrip("0")

    if numero.startswith("55") and len(numero) in (12,13):
        numero = numero[2:]

    if len(numero) == 10 and numero[2] in ("6789"):
        numero = numero[:2] + "9" + numero[2:]

    if len(numero) == 11 and numero[2] == "9" and int(numero[:2]) >=11:
        return "55" + numero

    return None

def melhor_whatsapp(telefone):
    """Recebe uma lista de telefones e devolve o primeiro que for celular válido."""
    for telefone in telefone:
        celular = normalizar_celular(telefone)
        if celular:
            return celular

    return None