@echo off
set PGPASSWORD=SUA_SENHA
set BIN="C:\Program Files\PostgreSQL\18\bin"
set BANCO=meu_banco
set ARQUIVO=C:\Backups\meu_banco.backup

%BIN%\createdb -U postgres %BANCO%
%BIN%\pg_restore -U postgres -d %BANCO% --no-owner --verbose "%ARQUIVO%"
pause
