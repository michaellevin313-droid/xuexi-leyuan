@echo off
chcp 65001 >nul
setlocal
title XuexiLeyuan Uninstall
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\uninstall.ps1"
if errorlevel 1 (
  echo.
  type "%~dp0setup\fail_uninstall.txt"
  echo.
  pause
)
exit /b 0
