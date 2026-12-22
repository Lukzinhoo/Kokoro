@echo off
rem Abre o Kokoro com o banco local. Basta dar dois cliques.
title Kokoro
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Falta instalar o Node.js.
  echo  Vou abrir o site: baixe a versao LTS, instale e abra este arquivo de novo.
  echo.
  start "" https://nodejs.org/pt
  pause
  exit /b 1
)

node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo.
  echo  O seu Node.js e antigo. Instale a versao LTS mais nova em https://nodejs.org
  echo.
  start "" https://nodejs.org/pt
  pause
  exit /b 1
)

if not exist "package.json" (
  echo.
  echo  Extraia o ZIP inteiro antes de abrir este arquivo:
  echo  botao direito no ZIP, "Extrair Tudo".
  echo.
  pause
  exit /b 1
)

echo.
echo  Preparando o Kokoro. Na primeira vez leva alguns minutos.
echo  Deixe esta janela aberta enquanto estiver usando.
echo.
call npm install --no-audit --no-fund
if errorlevel 1 goto erro
call npm run local -- --abrir
if errorlevel 1 goto erro
exit /b 0

:erro
echo.
echo  Algo deu errado. Tire uma foto desta janela para pedir ajuda.
echo.
pause
exit /b 1
