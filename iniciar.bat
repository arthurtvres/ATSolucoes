@echo off
REM Sobe o sistema AT: abre uma janela para o backend, outra para o frontend
REM e depois o navegador. Para parar, feche as duas janelas.
cd /d "%~dp0"

start "AT - Backend (API)" cmd /k "cd backend && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --reload-dir app"
start "AT - Frontend (tela)" cmd /k "cd frontend && npm run dev"

timeout /t 5 >nul
start http://localhost:5173
