"""Conversas do WhatsApp (o que entra e o que sai), no banco do sistema (Supabase)."""

from app.core.banco_sistema import conectar_sistema

ESQUEMA = """
-- Cada contato que já conversou com a empresa pelo WhatsApp.
CREATE TABLE IF NOT EXISTS whatsapp_contato (
    telefone       TEXT PRIMARY KEY,         -- com DDI: 5599981234567
    nome_perfil    TEXT,                     -- nome que a pessoa usa no WhatsApp
    cliente_id     INTEGER,                  -- cliente do ERP (quando a gente sabe quem é)
    ultima_entrada TIMESTAMP                 -- última mensagem DO CLIENTE (janela de 24h)
);
ALTER TABLE whatsapp_contato ENABLE ROW LEVEL SECURITY;
-- nome e código do cliente guardados aqui, para a lista de conversas não precisar ir ao ERP
ALTER TABLE whatsapp_contato ADD COLUMN IF NOT EXISTS cliente_nome TEXT;
ALTER TABLE whatsapp_contato ADD COLUMN IF NOT EXISTS cliente_codigo INTEGER;

-- Cada mensagem, recebida ou enviada.
CREATE TABLE IF NOT EXISTS whatsapp_mensagem (
    id           SERIAL PRIMARY KEY,
    wamid        TEXT UNIQUE,                -- código da mensagem na Meta
    telefone     TEXT NOT NULL REFERENCES whatsapp_contato(telefone),
    direcao      TEXT NOT NULL,              -- 'entrada' (cliente) ou 'saida' (empresa)
    tipo         TEXT NOT NULL,              -- 'texto', 'cobranca', 'imagem', 'documento', 'audio'...
    texto        TEXT,
    midia_id     TEXT,                       -- arquivo na Meta (imagem, PDF...)
    midia_nome   TEXT,
    status       TEXT,                       -- saída: 'enviado', 'entregue', 'lido' ou 'falhou'
    erro         TEXT,
    lida         BOOLEAN NOT NULL DEFAULT FALSE,  -- entrada: alguém da empresa já abriu
    data_hora    TIMESTAMP NOT NULL,
    usuario_nome TEXT,                       -- saída: quem enviou
    envio_id     INTEGER                     -- saída de cobrança: o registro em "envio"
);
CREATE INDEX IF NOT EXISTS whatsapp_mensagem_telefone_idx ON whatsapp_mensagem (telefone, data_hora);
ALTER TABLE whatsapp_mensagem ENABLE ROW LEVEL SECURITY;
"""

# Ordem dos status: um aviso atrasado ("entregue" depois de "lido") não volta o status para trás.
ORDEM_STATUS = {"enviado": 1, "entregue": 2, "lido": 3}


def guardar_contato(conexao, telefone: str, nome_perfil: str | None = None, cliente_id: int | None = None,
                    ultima_entrada=None, cliente_nome: str | None = None, cliente_codigo: int | None = None):
    conexao.execute(
        """INSERT INTO whatsapp_contato (telefone, nome_perfil, cliente_id, ultima_entrada, cliente_nome, cliente_codigo)
           VALUES (%s, %s, %s, %s, %s, %s)
           ON CONFLICT (telefone) DO UPDATE SET
               nome_perfil    = COALESCE(excluded.nome_perfil, whatsapp_contato.nome_perfil),
               cliente_id     = COALESCE(excluded.cliente_id, whatsapp_contato.cliente_id),
               cliente_nome   = COALESCE(excluded.cliente_nome, whatsapp_contato.cliente_nome),
               cliente_codigo = COALESCE(excluded.cliente_codigo, whatsapp_contato.cliente_codigo),
               ultima_entrada = GREATEST(excluded.ultima_entrada, whatsapp_contato.ultima_entrada)""",
        (telefone, nome_perfil, cliente_id, ultima_entrada, cliente_nome, cliente_codigo),
    )


def guardar_mensagem(dados: dict, contato: dict):
    """Grava a mensagem (e o contato). Se a mesma mensagem chegar duas vezes, grava uma só."""
    colunas = list(dados)
    with conectar_sistema() as conexao:
        guardar_contato(conexao, **contato)
        conexao.execute(
            f"INSERT INTO whatsapp_mensagem ({', '.join(colunas)}) "
            f"VALUES ({', '.join('%s' for _ in colunas)}) ON CONFLICT (wamid) DO NOTHING",
            [dados[c] for c in colunas],
        )


def atualizar_status(wamid: str, status: str, erro: str | None = None) -> bool:
    """Muda o status de uma mensagem que saiu. Só avança (enviado -> entregue -> lido); 'falhou' sempre vale."""
    with conectar_sistema() as conexao:
        atual = conexao.execute("SELECT status FROM whatsapp_mensagem WHERE wamid = %s", (wamid,)).fetchone()
        if atual is None:
            return False
        if status != "falhou" and ORDEM_STATUS.get(status, 0) <= ORDEM_STATUS.get(atual["status"], 0):
            return False
        conexao.execute(
            "UPDATE whatsapp_mensagem SET status = %s, erro = COALESCE(%s, erro) WHERE wamid = %s",
            (status, erro, wamid),
        )
        return True


def listar_conversas():
    """Cada contato com a última mensagem e quantas mensagens dele ninguém abriu ainda."""
    with conectar_sistema() as conexao:
        return conexao.execute(
            """SELECT c.*, u.direcao, u.tipo, u.texto, u.midia_nome, u.status, u.data_hora,
                      (SELECT COUNT(*) FROM whatsapp_mensagem n
                        WHERE n.telefone = c.telefone AND n.direcao = 'entrada' AND NOT n.lida) AS nao_lidas
               FROM whatsapp_contato c
               JOIN LATERAL (SELECT * FROM whatsapp_mensagem m WHERE m.telefone = c.telefone
                             ORDER BY m.data_hora DESC, m.id DESC LIMIT 1) u ON TRUE
               ORDER BY u.data_hora DESC"""
        ).fetchall()


def contato(telefone: str):
    with conectar_sistema() as conexao:
        return conexao.execute("SELECT * FROM whatsapp_contato WHERE telefone = %s", (telefone,)).fetchone()


def mensagens_de(telefone: str, limite: int = 300):
    """As últimas mensagens da conversa, da mais antiga para a mais nova."""
    with conectar_sistema() as conexao:
        linhas = conexao.execute(
            """SELECT id, wamid, direcao, tipo, texto, midia_id, midia_nome, status, erro, data_hora, usuario_nome
               FROM whatsapp_mensagem WHERE telefone = %s
               ORDER BY data_hora DESC, id DESC LIMIT %s""",
            (telefone, limite),
        ).fetchall()
    return list(reversed(linhas))


def marcar_lidas(telefone: str) -> int:
    with conectar_sistema() as conexao:
        return conexao.execute(
            "UPDATE whatsapp_mensagem SET lida = TRUE WHERE telefone = %s AND direcao = 'entrada' AND NOT lida",
            (telefone,),
        ).rowcount


def cliente_do_telefone(telefone: str) -> int | None:
    """De quem é este número? Pelo que a gente já sabe (cobranças enviadas para ele)."""
    with conectar_sistema() as conexao:
        linha = conexao.execute(
            "SELECT cliente_id FROM whatsapp_contato WHERE telefone = %s", (telefone,)
        ).fetchone()
    return linha["cliente_id"] if linha else None


def midia_existe(midia_id: str) -> bool:
    with conectar_sistema() as conexao:
        return conexao.execute(
            "SELECT 1 FROM whatsapp_mensagem WHERE midia_id = %s LIMIT 1", (midia_id,)
        ).fetchone() is not None
