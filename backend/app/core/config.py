from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Banco do ERP (somente leitura)
    db_host: str
    db_port: int = 5432
    db_name: str
    db_user: str
    db_password: str

    # Banco do SISTEMA (nosso: usuários, configurações, histórico de envios). Fica no Supabase.
    sistema_db_host: str = ""
    sistema_db_port: int = 5432
    sistema_db_name: str = "postgres"
    sistema_db_user: str = ""
    sistema_db_password: str = ""

    # E-mail pelo Brevo. A chave fica só no .env (BREVO_API_KEY).
    brevo_api_key: str = ""
    email_remetente: str = "cobranca@autoeauto.com.br"
    email_nome_remetente: str = "Auto e Auto Peças - Cobrança"
    email_responder_para: str = "autoeautofinanceiro@hotmail.com"
    # Logo na assinatura do e-mail (PNG/JPG na internet; e-mail não mostra SVG). Vazio = sem logo.
    email_logo_url: str = "https://www.autoeauto.com.br/wp-content/themes/autoeauto-b2b/assets/img/logo-web.png"

    # MODO TESTE: ligado por padrão. Com ele ligado, NENHUM e-mail vai para o cliente:
    # tudo vai para o endereço de teste abaixo. Para desligar, ponha EMAIL_MODO_TESTE=false no .env.
    email_modo_teste: bool = True
    email_destino_teste: str = "cobranca@autoeauto.com.br"

    # WhatsApp (API oficial da Meta). Token só no .env.
    whatsapp_token: str = ""
    whatsapp_numero_id: str = ""      # "Phone Number ID" na Meta
    whatsapp_conta_id: str = ""       # "WhatsApp Business Account ID"
    whatsapp_versao_api: str = "v25.0"
    whatsapp_modelo_cobranca: str = "cobranca_titulos_em_aberto"  # modelo aprovado na Meta
    whatsapp_modelo_idioma: str = "pt_BR"
    # MODO TESTE (ligado por padrão): nenhuma mensagem vai para o cliente,
    # tudo vai para o número abaixo (com DDI: 5599...). Para desligar: WHATSAPP_MODO_TESTE=false
    # Webhook (a Meta avisando o sistema). A chave secreta do app confere que o aviso é mesmo da Meta.
    whatsapp_app_secret: str = ""     # Meta > app > Configurações do app > Básico > Chave secreta
    whatsapp_verify_token: str = ""   # senha combinada que a gente digita na Meta ao cadastrar o webhook
    whatsapp_modo_teste: bool = True
    whatsapp_destino_teste: str = ""

    # Login. A chave assina o "crachá" (token) de quem entrou; fica só no .env.
    sessao_chave: str
    sessao_horas: int = 8                # depois disso, precisa entrar de novo
    sessao_cookie_seguro: bool = False   # True no servidor (só manda o cookie por HTTPS)

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
