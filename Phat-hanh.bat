@echo off
rem ===========================================================================
rem  Phat-hanh.bat - bam dup de dua KOTES len may chu (VPS), hoac dua ban moi len.
rem  Web chay tren may chu, tat may nay van dung duoc.
rem
rem   1. Vao dung thu muc chua file nay (duong dan co dau cach, dau tieng Viet deu duoc).
rem   2. Kiem tra Node.js 22 tro len; chua co thi tai ban LTS tu nodejs.org, khong can quyen admin.
rem   3. Goi scripts\vps\deploy.mjs: lay code moi nhat, gui len VPS, build, khoi dong, hien link.
rem
rem  Chay kem tuy chon: --setup, --move-data, --restore FILE, --backup, --status
rem  Huong dan: DEPLOY.md. Chu trong file nay khong dau de cua so cmd nao cung hien dung.
rem ===========================================================================
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title KOTES - Phat hanh
cd /d "%~dp0"
if errorlevel 1 goto fail

echo.
echo  Kiem tra Node.js...
set "NODE_DIR=%LOCALAPPDATA%\KOTES\node"
call :node_major
if %NODE_MAJOR% GEQ 22 goto have_node
if exist "%NODE_DIR%\node.exe" set "PATH=%NODE_DIR%;%PATH%"
call :node_major
if %NODE_MAJOR% GEQ 22 goto have_node
echo       Chua co Node.js 22 tro len, tai ban moi (khoang 1 phut)...
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\vps\get-node.ps1"
if errorlevel 1 (
  echo.
  echo  Khong tai duoc Node.js. Kiem tra mang roi chay lai,
  echo  hoac tu cai ban LTS o https://nodejs.org
  goto fail
)
set "PATH=%NODE_DIR%;%PATH%"
call :node_major
if %NODE_MAJOR% LSS 22 (
  echo  Da tai Node.js nhung khong chay duoc. Tu cai ban LTS o https://nodejs.org
  goto fail
)
:have_node
echo       OK

node "scripts\vps\deploy.mjs" %*
if errorlevel 1 goto fail
echo.
echo  ==========================================
echo   XONG
echo  ==========================================
if not defined KOTES_NO_PAUSE pause
exit /b 0

:fail
echo.
echo  ==========================================
echo   CHUA XONG. Doc dong bao loi o tren, sua roi chay lai file nay.
echo  ==========================================
if not defined KOTES_NO_PAUSE pause
exit /b 1

:node_major
set "NODE_MAJOR=0"
where node >nul 2>nul || exit /b 0
for /f %%v in ('node -p "parseInt(process.versions.node)" 2^>nul') do set "NODE_MAJOR=%%v"
exit /b 0
