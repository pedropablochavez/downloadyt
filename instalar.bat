@echo off
title Instalar downloadyt
if not exist "%~dp0host\install.ps1" (
  echo Primero descomprime el ZIP: clic derecho, "Extraer todo".
  echo Luego abre instalar.bat desde la carpeta descomprimida.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0host\install.ps1"
if errorlevel 1 (
  echo.
  echo La instalacion no termino. Revisa el error de arriba y vuelve a intentarlo.
)
pause
