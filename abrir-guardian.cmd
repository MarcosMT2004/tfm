@echo off
rem Abre la app del Guardian con doble clic (Windows). Lo hace todo abrir-guardian.ps1.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0abrir-guardian.ps1" %*
if errorlevel 1 pause
