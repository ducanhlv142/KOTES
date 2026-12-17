@echo off
rem KOTES: double-click to run. Options: --tunnel (for iPhone), --dev, --port 3000, --no-pull, --rebuild, --reinstall
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title KOTES
where node >nul 2>nul
if not errorlevel 1 goto run
echo Chua co Node.js. Dang cai Node.js LTS bang winget...
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul
if not errorlevel 1 goto run
echo Khong cai duoc Node.js tu dong. Tai o https://nodejs.org roi chay lai.
pause
exit /b 1
:run
node scripts\local\kotes.mjs %*
if errorlevel 1 pause
