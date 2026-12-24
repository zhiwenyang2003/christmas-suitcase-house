@echo off
setlocal
cd /d "%~dp0"
title Christmas Suitcase House

set "NODE_EXE=node"
where node >nul 2>nul
if errorlevel 1 set "NODE_EXE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if not exist "%NODE_EXE%" (
  where node >nul 2>nul
  if errorlevel 1 goto no_node
)

if not exist "node_modules\vite\bin\vite.js" (
  echo Installing website packages for the first time. Please wait...
  where npm >nul 2>nul
  if errorlevel 1 goto no_npm
  call npm install
  if errorlevel 1 goto install_failed
)

if /i "%~1"=="--check" (
  echo Setup check passed. Node and website packages are ready.
  "%NODE_EXE%" --version
  exit /b 0
)

echo Starting the website. Keep this window open.
echo If the browser does not open, visit http://127.0.0.1:5173/
"%NODE_EXE%" "node_modules\vite\bin\vite.js" --host 127.0.0.1 --port 5173 --strictPort --open
echo.
echo The website has stopped. Press any key to close this window.
pause >nul
exit /b 0

:no_node
echo Node.js is missing. Install the Windows Installer from:
echo https://nodejs.org/en/download/
echo Then double-click START_HERE.cmd again.
pause
exit /b 1

:no_npm
echo Website packages are missing and npm is unavailable.
echo Install Node.js from https://nodejs.org/en/download/ and try again.
pause
exit /b 1

:install_failed
echo Package installation failed. Check your network and try again.
pause
exit /b 1
