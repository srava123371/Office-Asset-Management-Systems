@echo off
cd /d "%~dp0"
start "Django backend" /D "%~dp0backend" "%~dp0venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8000
start "React frontend" /D "%~dp0frontend" cmd /k npm.cmd run dev
timeout /t 5 /nobreak >nul
start http://127.0.0.1:5173/
