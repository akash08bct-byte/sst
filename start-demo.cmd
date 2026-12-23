@echo off
setlocal
cd /d "%~dp0"
curl.exe -fs --max-time 2 http://127.0.0.1:5174/api/v1/openapi.json >nul
if not errorlevel 1 (
  echo Demo already running at http://127.0.0.1:5174
  exit /b 0
)
"%~dp0node-v22.16.0-win-x64\node.exe" permission-audit\start-demo.mjs
