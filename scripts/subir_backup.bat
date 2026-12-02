@echo off
setlocal EnableDelayedExpansion
chcp 65001 >nul

REM ============================================================
REM  CONFIGURE AQUI
REM ============================================================
set "ORIGEM=C:\Users\arthu\Documents"
set "DESTINO=D:\Backups"
REM  DESTINO pode ser outro disco, pendrive ou pasta de rede, ex: \\servidor\backup
set "PREFIXO=backup"
set "MANTER_ULTIMOS=7"
REM ============================================================

REM Data/hora no formato AAAA-MM-DD_HH-MM (independe do idioma do Windows)
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm"') do set "STAMP=%%i"

set "TEMP_ZIP=%TEMP%\%PREFIXO%_%STAMP%.zip"
set "ARQUIVO_FINAL=%DESTINO%\%PREFIXO%_%STAMP%.zip"

if not exist "%ORIGEM%" (
    echo [ERRO] Pasta de origem nao encontrada: %ORIGEM%
    pause & exit /b 1
)

if not exist "%DESTINO%" (
    mkdir "%DESTINO%" 2>nul
    if errorlevel 1 (
        echo [ERRO] Nao foi possivel acessar/criar o destino: %DESTINO%
        pause & exit /b 1
    )
)

echo.
echo Compactando "%ORIGEM%" ...
powershell -NoProfile -Command "Compress-Archive -Path '%ORIGEM%\*' -DestinationPath '%TEMP_ZIP%' -Force"
if errorlevel 1 (
    echo [ERRO] Falha ao compactar.
    pause & exit /b 1
)

echo Enviando para "%DESTINO%" ...
copy /y "%TEMP_ZIP%" "%ARQUIVO_FINAL%" >nul
if errorlevel 1 (
    echo [ERRO] Falha ao copiar o backup para o destino.
    del "%TEMP_ZIP%" 2>nul
    pause & exit /b 1
)
del "%TEMP_ZIP%" 2>nul

echo Removendo backups antigos (mantendo os %MANTER_ULTIMOS% mais recentes) ...
powershell -NoProfile -Command "Get-ChildItem '%DESTINO%' -Filter '%PREFIXO%_*.zip' | Sort-Object LastWriteTime -Descending | Select-Object -Skip %MANTER_ULTIMOS% | Remove-Item -Force"

echo.
echo [OK] Backup concluido: %ARQUIVO_FINAL%
pause
endlocal
