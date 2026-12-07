@echo off
setlocal
cd /d "%~dp0"

if not defined PORT set PORT=8000
set URL=http://127.0.0.1:%PORT%

set PYTHON_CMD=
where py >nul 2>&1
if %errorlevel%==0 (
    py -3 --version >nul 2>&1
    if %errorlevel%==0 set PYTHON_CMD=py -3
)
if not defined PYTHON_CMD (
    where python >nul 2>&1
    if %errorlevel%==0 set PYTHON_CMD=python
)
if not defined PYTHON_CMD (
    echo Python 3 is not installed.
    echo Download it from https://www.python.org/downloads/ and check "Add Python to PATH".
    pause
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo Creating virtual environment (.venv^)...
    %PYTHON_CMD% -m venv .venv
    if errorlevel 1 (
        echo Failed to create virtual environment.
        pause
        exit /b 1
    )
)

".venv\Scripts\python.exe" -c "import django, PIL" >nul 2>&1
if errorlevel 1 (
    echo Installing dependencies from requirements.txt...
    ".venv\Scripts\python.exe" -m pip install -r requirements.txt
    if errorlevel 1 (
        echo Failed to install dependencies.
        pause
        exit /b 1
    )
)

echo Starting Profile Card Generator at %URL% - press Ctrl+C to stop.
if not defined NO_BROWSER (
    start "" "%URL%"
)

".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:%PORT% --noreload
if errorlevel 1 (
    pause
    exit /b 1
)
