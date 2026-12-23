@echo off
setlocal
set "PATH=%~dp0node-v22.16.0-win-x64;%PATH%"
cd /d "%~dp0sst-web" || exit /b 1
call npm.cmd --version || exit /b 1
curl.exe -fs --max-time 3 http://127.0.0.1:3000/api/v1/openapi.json >nul
if errorlevel 1 start "SST API" /b cmd.exe /d /c "npm.cmd run dev"
curl.exe -fs --max-time 3 http://localhost:5173/ >nul
if errorlevel 1 start "SST UI" /b cmd.exe /d /c "npm.cmd run ui -- --strictPort"
for /l %%i in (1,1,30) do (
  curl.exe -fs --max-time 2 http://localhost:5173/api/v1/openapi.json >nul && goto ready
  timeout /t 1 /nobreak >nul
)
echo SST did not respond. Check the server output above.
exit /b 1
:ready
echo SST is running at http://localhost:5173
