@echo off
REM chenfu / 24001010609 / 2026-12-07
setlocal
title QQ Music - chenfu 24001010609
cd /d "%~dp0"

echo ==========================================
echo   QQ Music Project   chenfu 24001010609
echo ==========================================
echo.

netstat -ano | findstr ":8609" >nul
if %errorlevel%==0 goto already_running

where node >nul 2>nul
if %errorlevel%==1 goto no_node

if exist "node_modules\" goto run_server
echo Installing dependencies, please wait...
call npm install
if %errorlevel% neq 0 goto install_failed

:run_server
echo Starting server: http://localhost:8609
echo Keep this window open. Close it to stop the server.
echo.
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://localhost:8609/index.html'"
call npm start
echo.
echo Server stopped.
pause
exit /b 0

:already_running
echo Server is already running at http://localhost:8609
echo Browser opened. Press any key to close this window.
start "" "http://localhost:8609/index.html"
pause >nul
exit /b 0

:no_node
echo [ERROR] Node.js not found. Please install Node.js 18 or later.
pause
exit /b 1

:install_failed
echo [ERROR] npm install failed. Please check your network or npm config.
pause
exit /b 1
