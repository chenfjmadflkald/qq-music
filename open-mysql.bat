@echo off
setlocal
title chenfu QQ Music - MySQL
set "MYSQL_EXE=D:\mysql1\bin\mysql.exe"

if not exist "%MYSQL_EXE%" (
  echo MySQL client not found: %MYSQL_EXE%
  pause
  exit /b 1
)

"%MYSQL_EXE%" -h 127.0.0.1 -P 3306 -u root -pChenfu123 --default-character-set=utf8mb4 -D chenfu_qqmusic --init-command="SHOW TABLES;"

if errorlevel 1 (
  echo.
  echo Could not open chenfu_qqmusic. Make sure the MySQL80 service is running.
  pause
)
