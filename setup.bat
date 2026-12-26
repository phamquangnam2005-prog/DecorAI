@echo off
chcp 65001 >nul
echo ======================================================
echo   DECOR AI SYSTEM - CAI DAT MOI TRUONG (WINDOWS)
echo ======================================================

if not exist "backend\.env" (
    copy "backend\.env.example" "backend\.env" >nul
    echo [OK] Da tao backend\.env tu file mau.
)
if not exist "frontend\.env" (
    copy "frontend\.env.example" "frontend\.env" >nul
    echo [OK] Da tao frontend\.env tu file mau.
)

echo.
echo [1/3] Tao moi truong ao Python (backend\.venv)...
if not exist "backend\.venv\Scripts\python.exe" (
    python -m venv backend\.venv
    if errorlevel 1 (
        echo [LOI] Khong tim thay Python. Vui long cai Python 3.11+ va thu lai.
        pause
        exit /b 1
    )
)

echo [2/3] Cai dat thu vien Backend...
backend\.venv\Scripts\python.exe -m pip install --upgrade pip
backend\.venv\Scripts\pip.exe install -r backend\requirements.txt
if errorlevel 1 (
    echo [LOI] Cai thu vien Python that bai. Kiem tra ket noi mang hoac phien ban Python.
    pause
    exit /b 1
)

echo.
echo [3/3] Cai dat thu vien Frontend...
pushd frontend
call npm install
if errorlevel 1 (
    popd
    echo [LOI] Cai thu vien Node.js that bai. Vui long kiem tra Node.js LTS.
    pause
    exit /b 1
)
popd

echo.
echo ======================================================
echo   HOAN TAT!
echo   Buoc tiep theo:
echo   1. Dien DATABASE_URL va GEMINI_API_KEY trong backend\.env (neu co)
echo   2. Chay start.bat de mo ung dung
echo ======================================================
pause
