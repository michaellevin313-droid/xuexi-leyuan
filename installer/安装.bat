@echo off
chcp 65001 >nul
setlocal
title XuexiLeyuan Setup
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\install.ps1"
if errorlevel 1 goto fallback
exit /b 0

:fallback
echo.
type "%~dp0setup\fail_install.txt"
echo.
if not exist "%LOCALAPPDATA%\XuexiLeyuan" mkdir "%LOCALAPPDATA%\XuexiLeyuan"
xcopy "%~dp0game\*" "%LOCALAPPDATA%\XuexiLeyuan\" /E /I /Y /Q >nul
if exist "%LOCALAPPDATA%\XuexiLeyuan\index.html" start "" "%LOCALAPPDATA%\XuexiLeyuan\index.html"
pause
exit /b 1
