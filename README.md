# AT · Sistema de Cobrança

Primeiro módulo do ERP **AT**: lista os clientes com título vencido e não pago,
gera o PDF dos títulos de cada cliente e (em construção) envia a cobrança por e-mail e WhatsApp.

- **Backend:** Python + FastAPI (pasta `backend`)
- **Frontend:** React + Vite (pasta `frontend`)
- **Banco do ERP:** PostgreSQL — o sistema **só lê**, nunca grava
- **Banco do sistema:** Postgres no Supabase (`SISTEMA_DB_*` no `.env`) — configurações, clientes bloqueados e histórico de envios. As tabelas são criadas sozinhas quando o backend sobe.

---

## Rodar no dia a dia

Dê dois cliques em **`iniciar.bat`** (na raiz do projeto).

Ele abre duas janelas (backend e frontend) e o navegador em <http://localhost:5173>.
Para parar o sistema, feche as duas janelas.

### Ou pelos comandos, em dois terminais

```powershell
# terminal 1 — backend (API), dentro da pasta backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --reload-dir app
```

```powershell
# terminal 2 — frontend (tela), dentro da pasta frontend
npm run dev
```

| Endereço | O que é |
|---|---|
| <http://localhost:5173> | A tela do sistema |
| <http://127.0.0.1:8000/docs> | Swagger: testar as rotas da API |

---

## Instalar num PC novo (só uma vez)

**Precisa ter:** Python 3.13, Node.js e Git.
Use uma pasta **fora do OneDrive** (ex.: `C:\dev`) — o OneDrive trava o `.venv` e o `node_modules`.

```powershell
# 1) backend: ambiente do Python e bibliotecas (dentro da pasta backend)
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

```powershell
# 2) frontend: bibliotecas do React (dentro da pasta frontend)
npm install
```

3. **Configuração:** copie `backend/.env.example` para `backend/.env` e preencha
   o banco do ERP, o banco do sistema (Supabase), a chave do Brevo e a `SESSAO_CHAVE`.
   O `.env` guarda senhas e **nunca** vai para o git.

4. **Primeiro usuário** (dentro da pasta backend):
   ```powershell
   .\.venv\Scripts\python.exe -m app.scripts.criar_usuario
   ```
   Pede nome, e-mail e senha (a senha não aparece na tela). Para trocar a senha de alguém,
   acrescente `--senha` no fim do comando.

---

## Coisas importantes

- **Modo teste do e-mail:** vem **ligado**. Enquanto estiver ligado, nenhum e-mail
  vai para cliente: tudo vai para `cobranca@autoeauto.com.br`. Para desligar,
  `EMAIL_MODO_TESTE=false` no `.env` (e reinicie o backend).
- **Login:** todas as telas e rotas exigem login. A senha é guardada só como hash bcrypt.
  A sessão dura 8 horas. Depois de 5 senhas erradas, o usuário espera 5 minutos.
- **Dias para cobrar:** muda na própria tela, aba **Configuração**.
- **Banco do ERP é somente leitura:** a conexão abre com `default_transaction_read_only=on`.
  Nada do sistema é gravado no banco da empresa.

## Estrutura

```
backend/app/
├── core/        configuração, conexão com o ERP, banco do sistema (Supabase)
└── modules/     um módulo por assunto (titulos, clientes, empresas,
                 configuracoes, relatorios). Cada um tem:
                 router.py (rotas) → service.py (regras, porta pública) → repository.py (SQL)
frontend/src/
├── app/         casca do sistema e lista de módulos
├── layout/      menu lateral e moldura
├── shared/      peças reaproveitadas (ícones, paginação, abas...)
└── modules/     um módulo por assunto (cobranca)
scripts/         .bat de backup e restauração do PostgreSQL
```

**Regra dos módulos:** o `router` só chama o `service` do próprio módulo; um módulo só
usa outro pelo `service.py` dele, nunca pelo `repository`.

## Problemas comuns

| Problema | Solução |
|---|---|
| Tela mostra "Failed to fetch" | O backend não está rodando: abra o `iniciar.bat` de novo. |
| Backend não sobe: `Extra inputs are not permitted` | Tem uma linha no `.env` que o sistema não conhece. Confira os nomes com o `.env.example`. |
| `authentication method 10 not supported` (ERP antigo) | O PostgreSQL precisa do login `md5` no `pg_hba.conf`. |
| `relação ... não existe` | Falta o `search_path` no banco: `ALTER DATABASE nome SET search_path TO dados, wv, public;` |
