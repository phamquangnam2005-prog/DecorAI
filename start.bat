@echo off
chcp 65001 >nul
echo ======================================================
echo   DANG KHOI DONG DECOR AI SYSTEM...
echo ======================================================

if not exist "backend\.venv\Scripts\python.exe" (
    echo [LOI] Chua cai moi truong. Hay chay setup.bat truoc!
    pause
    exit /b 1
)

start "Decor AI - Backend (FastAPI)" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
start "Decor AI - Frontend (React)" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 3 /nobreak >nul
start http://localhost:5173

echo Da khoi dong:
echo   - Frontend: http://localhost:5173
echo   - Backend Swagger: http://localhost:8000/docs
