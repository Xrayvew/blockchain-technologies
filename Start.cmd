@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js or open the folder with VS Code Live Server.
  pause
  exit /b 1
)
set "PORT=8139"
node serve.js --open
if errorlevel 1 pause
