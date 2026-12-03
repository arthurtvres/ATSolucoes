"""Formatações em português usadas por vários módulos."""


def moeda(valor) -> str:
    return "R$ " + f"{valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def data_br(data) -> str:
    """date/datetime ou texto '2026-11-21' -> '21/11/2026'."""
    if hasattr(data, "strftime"):
        return data.strftime("%d/%m/%Y")
    return "/".join(reversed(str(data)[:10].split("-")))
