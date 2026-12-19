@echo off
cd /d "%~dp0"
python -m venv venv || goto fail
venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
cd backend
..\venv\Scripts\python.exe manage.py makemigrations inventory || goto fail
..\venv\Scripts\python.exe manage.py migrate || goto fail
..\venv\Scripts\python.exe manage.py shell -c "exec(open('seed.py').read())" || goto fail
..\venv\Scripts\python.exe manage.py createsuperuser
cd ..\frontend
call npm.cmd install || goto fail
echo Setup finished. Run Start.bat.
pause
exit /b 0
:fail
echo Setup failed. Check the error above.
pause
exit /b 1
