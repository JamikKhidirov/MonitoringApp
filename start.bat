@echo off
chcp 65001 >nul
cd /d "%~dp0"

where py >nul 2>nul
if not errorlevel 1 goto use_py

where python >nul 2>nul
if not errorlevel 1 goto use_python

echo.
echo Python не найден. Установите Python 3.8+ с https://www.python.org/downloads/
echo При установке отметьте галочку "Add Python to PATH".
echo.
pause
exit /b 1

:use_py
py -3 start.py %*
if errorlevel 1 pause
exit /b %errorlevel%

:use_python
python start.py %*
if errorlevel 1 pause
exit /b %errorlevel%
