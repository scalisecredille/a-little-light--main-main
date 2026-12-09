@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js LTS, then reopen this file.
  pause
  exit /b 1
)
echo Open http://localhost:3000 in Chrome or Edge.
node scripts/serve.mjs
pause
