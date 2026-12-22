@echo off
rem ===========================================================================
rem  KOTES - bam dup la chay.
rem
rem  File nay dung duoc o 2 cho:
rem   - Nam trong thu muc code KOTES: chay luon code o day.
rem   - Chep rieng ra Desktop (hoac bat ky dau): lan dau tu tai code ve
rem     %USERPROFILE%\KOTES, cac lan sau chay tu do.
rem
rem  Moi lan chay, file nay:
rem   1. Kiem tra winget (de tu cai phan mem con thieu).
rem   2. Kiem tra Git, chua co thi tu cai.
rem   3. Kiem tra Node.js 22 tro len, chua co hoac qua cu thi tu cai ban LTS.
rem   4. Kiem tra code KOTES, chua co thi tai tu GitHub.
rem   5. Hien menu chon cach chay (hoac chay thang neu co tham so).
rem   6. Goi scripts\local\kotes.mjs: keo ban moi, cai thu vien, tao .env,
rem      cap nhat CSDL, build, chay web + tien trinh nhac, mo trinh duyet.
rem
rem  Chay thang khong qua menu: kotes.bat --tunnel  (hoac --dev, --port 3000,
rem  --no-pull, --rebuild, --reinstall, --no-worker, --no-open).
rem  Doi noi dat code: dat bien moi truong KOTES_DIR truoc khi chay.
rem  KOTES_DRY_RUN=1: chi kiem tra, khong chay (CI dung de thu file nay).
rem
rem  Chu trong file khong dau de cua so cmd nao cung hien dung.
rem ===========================================================================
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title KOTES
set "REPO_URL=https://github.com/ducanhlv142/KOTES.git"
set "SELF=%~f0"
set "HERE=%~dp0"
if "%HERE:~-1%"=="\" set "HERE=%HERE:~0,-1%"

echo.
echo  ==========================================
echo    KOTES - Lich am duong, nhac gio, sinh nhat
echo  ==========================================
echo.

rem ---------------------------------------------------------------------------
rem  Thu muc code
rem ---------------------------------------------------------------------------
if exist "%HERE%\scripts\local\kotes.mjs" (
  set "KOTES_DIR=%HERE%"
) else if not defined KOTES_DIR (
  set "KOTES_DIR=%USERPROFILE%\KOTES"
)
echo  Thu muc KOTES: %KOTES_DIR%
echo.

rem ---------------------------------------------------------------------------
rem  [1/4] winget
rem ---------------------------------------------------------------------------
echo  [1/4] Kiem tra winget (trinh cai phan mem cua Windows)...
set "HAS_WINGET=1"
where winget >nul 2>nul || set "HAS_WINGET=0"
if "%HAS_WINGET%"=="1" (
  echo        OK
) else (
  echo        Khong co winget. Neu thieu Git hoac Node.js se phai cai tay.
  echo        Cai winget: mo Microsoft Store, tim "App Installer".
)

rem ---------------------------------------------------------------------------
rem  [2/4] Git
rem ---------------------------------------------------------------------------
echo  [2/4] Kiem tra Git...
call :find_git
if "%HAS_GIT%"=="0" (
  if "%HAS_WINGET%"=="0" (
    echo        Chua co Git. Tai o https://git-scm.com/download/win roi chay lai file nay.
    goto fail
  )
  echo        Chua co Git. Dang cai bang winget, cho 1-2 phut...
  winget install --id Git.Git -e --source winget --accept-source-agreements --accept-package-agreements
  set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
  call :find_git
  if "!HAS_GIT!"=="0" (
    echo        Cai Git xong nhung chua nhan. Dong cua so nay, mo lai file .bat.
    goto fail
  )
)
for /f "tokens=3" %%v in ('git --version') do echo        OK, Git %%v

rem ---------------------------------------------------------------------------
rem  [3/4] Node.js 22+
rem ---------------------------------------------------------------------------
echo  [3/4] Kiem tra Node.js (can ban 22 tro len)...
call :find_node
if "%NODE_MAJOR%"=="0" (
  set "NODE_WHY=Chua co Node.js."
) else if %NODE_MAJOR% LSS 22 (
  set "NODE_WHY=Node.js dang la ban %NODE_MAJOR%, qua cu."
) else (
  goto node_ok
)
if "%HAS_WINGET%"=="0" (
  echo        %NODE_WHY% Tai ban LTS o https://nodejs.org roi chay lai file nay.
  goto fail
)
echo        %NODE_WHY% Dang cai Node.js LTS bang winget, cho 1-2 phut...
winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-source-agreements --accept-package-agreements
set "PATH=%ProgramFiles%\nodejs;%PATH%"
call :find_node
if %NODE_MAJOR% LSS 22 (
  echo        Cai Node.js xong nhung chua nhan. Dong cua so nay, mo lai file .bat.
  goto fail
)
:node_ok
for /f %%v in ('node -v') do echo        OK, Node.js %%v

rem ---------------------------------------------------------------------------
rem  [4/4] Code KOTES
rem ---------------------------------------------------------------------------
echo  [4/4] Kiem tra code KOTES...
if exist "%KOTES_DIR%\scripts\local\kotes.mjs" (
  echo        OK
  goto code_ok
)
if exist "%KOTES_DIR%\*" (
  dir /b "%KOTES_DIR%" 2>nul | findstr "." >nul && (
    echo        Thu muc %KOTES_DIR% da co file khac, khong phai code KOTES.
    echo        Doi ten hoac xoa thu muc do, hoac dat KOTES_DIR sang cho khac.
    goto fail
  )
)
echo        Chua co code. Dang tai tu %REPO_URL% ...
echo        Neu GitHub hoi dang nhap, dang nhap bang tai khoan co quyen xem repo.
git clone "%REPO_URL%" "%KOTES_DIR%"
if errorlevel 1 (
  echo        Tai code khong duoc. Kiem tra mang va quyen truy cap repo.
  goto fail
)
echo        Da tai code ve %KOTES_DIR%
:code_ok
cd /d "%KOTES_DIR%"

rem Co tham so thi chay thang, khong hien menu.
if not "%~1"=="" (
  set "ARGS=%*"
  goto run
)

rem ---------------------------------------------------------------------------
rem  Menu
rem ---------------------------------------------------------------------------
:menu
echo.
echo  ------------------------------------------
echo   Chon cach chay:
echo  ------------------------------------------
echo   1. Chay KOTES tren may nay (thuong dung)
echo   2. Chay va mo cho iPhone/may khac (HTTPS; co dinh neu da bam T)
echo   3. Chay, khong cap nhat ban moi tu GitHub
echo   4. Build lai roi chay (khi giao dien loi la)
echo   5. Cai lai thu vien, build lai roi chay (khi bao loi thu vien)
echo   6. Che do phat trien (sua code thay ngay)
echo   7. Sua cau hinh .env (email, AI, Telegram...)
echo   8. Tao loi tat KOTES tren Desktop
echo   9. Mo thu muc KOTES
echo   T. Dat dia chi co dinh cho iPhone (Tailscale, lam 1 lan)
echo   G. Cai dang nhap bang Google (lam 1 lan)
echo   0. Thoat
echo.
choice /c 1234567890TG /n /m "  Bam so (1-9, T, G, 0): "
set "PICK=%errorlevel%"
set "ARGS="
if "%PICK%"=="1" goto run
if "%PICK%"=="2" (set "ARGS=--tunnel" & goto run)
if "%PICK%"=="3" (set "ARGS=--no-pull" & goto run)
if "%PICK%"=="4" (set "ARGS=--rebuild" & goto run)
if "%PICK%"=="5" (set "ARGS=--reinstall --rebuild" & goto run)
if "%PICK%"=="6" (set "ARGS=--dev" & goto run)
if "%PICK%"=="7" goto edit_env
if "%PICK%"=="8" goto shortcut
if "%PICK%"=="9" (start "" explorer "%KOTES_DIR%" & goto menu)
if "%PICK%"=="11" (set "ARGS=--setup-fixed --tunnel" & goto run)
if "%PICK%"=="12" (set "ARGS=--setup-google" & goto run)
exit /b 0

:edit_env
if not exist ".env" (
  if exist ".env.example" (
    copy /y ".env.example" ".env" >nul
    echo   Chua co .env, da tao tu .env.example. Lan chay dau se tu dien AUTH_SECRET va khoa thong bao.
  )
)
echo   Dang mo .env bang Notepad. Sua xong luu lai, dong Notepad roi chay lai.
start "" /wait notepad ".env"
goto menu

:shortcut
set "LNK=%USERPROFILE%\Desktop\KOTES.lnk"
set "ICO=%KOTES_DIR%\src\app\favicon.ico"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:LNK); $s.TargetPath=$env:SELF; $s.WorkingDirectory=$env:KOTES_DIR; if (Test-Path $env:ICO) { $s.IconLocation=$env:ICO }; $s.Description='KOTES'; $s.Save()"
if errorlevel 1 (
  echo   Khong tao duoc loi tat.
) else (
  echo   Da tao loi tat KOTES tren Desktop.
)
goto menu

rem ---------------------------------------------------------------------------
rem  Chay
rem ---------------------------------------------------------------------------
:run
echo.
echo  Dang chay KOTES %ARGS%
echo  Lan dau mat vai phut (cai thu vien, build). Cac lan sau vai giay.
echo  Tat KOTES: bam Ctrl+C trong cua so nay (hoac dong cua so).
echo.
rem KOTES_DRY_RUN=1: chi kiem tra cac buoc tren roi dung (dung cho CI).
if defined KOTES_DRY_RUN (
  echo  [thu] node "%KOTES_DIR%\scripts\local\kotes.mjs" %ARGS%
  exit /b 0
)
node "%KOTES_DIR%\scripts\local\kotes.mjs" %ARGS%
set "CODE=%errorlevel%"
if "%CODE%"=="0" exit /b 0
echo.
echo  ==========================================
echo   KOTES dung voi loi (ma %CODE%).
echo  ==========================================
echo   Thu lan luot:
echo    - Doc dong bao loi mau do o tren.
echo    - Chay lai, chon 4 (build lai) hoac 5 (cai lai thu vien).
echo    - Bao "port 3000 dang dung": tat cua so KOTES cu, hoac chay
echo      kotes.bat --port 3001
echo    - Loi git pull do sua code dang do: chon 3 (khong cap nhat).
echo.
pause
exit /b %CODE%

:fail
echo.
echo  Chua chay duoc KOTES. Xem huong dan o tren roi thu lai.
echo.
pause
exit /b 1

rem ---------------------------------------------------------------------------
rem  Ham phu
rem ---------------------------------------------------------------------------
:find_git
set "HAS_GIT=1"
where git >nul 2>nul && exit /b 0
if exist "%ProgramFiles%\Git\cmd\git.exe" (
  set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
  exit /b 0
)
set "HAS_GIT=0"
exit /b 0

:find_node
set "NODE_MAJOR=0"
where node >nul 2>nul || (
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
)
where node >nul 2>nul || exit /b 0
for /f %%v in ('node -p "parseInt(process.versions.node)"') do set "NODE_MAJOR=%%v"
exit /b 0
