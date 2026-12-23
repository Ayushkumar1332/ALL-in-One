
@echo off
title All in One
cd /d "%~dp0"

set "PYTHON=%~dp0..\.venv\Scripts\python.exe"

if not exist "%PYTHON%" (
    echo Python environment not found!
    pause
    exit /b 1
)

"%PYTHON%" app.py
pause
