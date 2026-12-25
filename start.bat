@echo off
title Lead Management System - Launcher
setlocal enabledelayedexpansion

for %%I in ("%~dp0.") do set "PROJECT_DIR=%%~fI"
set "MYSQL_BIN=C:\xampp\mysql\bin\mysql.exe"
set "MYSQLD_BIN=C:\xampp\mysql\bin\mysqld.exe"
set "MYSQL_INI=C:\xampp\mysql\bin\my.ini"

echo ========================================================
echo   Lead Management System - Starting Locally...
echo ========================================================
echo.

:: 1. Start MySQL if not already running
netstat -ano | findstr ":3306 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    if exist "%MYSQLD_BIN%" (
        echo [1/4] Starting XAMPP MySQL...
        start "LMS - MySQL" /MIN "%MYSQLD_BIN%" --defaults-file="%MYSQL_INI%" --standalone
        timeout /t 4 /nobreak >nul
    ) else (
        echo [1/4] WARNING: XAMPP MySQL not found at %MYSQLD_BIN%
        echo       Please start MySQL manually from XAMPP Control Panel.
    )
) else (
    echo [1/4] MySQL is already running on port 3306.
)

:: 2. Import DB only if lead_management database does not exist yet
if exist "%MYSQL_BIN%" (
    "%MYSQL_BIN%" -u root -e "USE lead_management;" >nul 2>&1
    if errorlevel 1 (
        echo [2/4] First-time setup: Importing database\lead_management.sql...
        "%MYSQL_BIN%" -u root < "%PROJECT_DIR%\database\lead_management.sql"
        if errorlevel 1 (
            echo       WARNING: Could not auto-import SQL. Make sure MySQL is running.
        ) else (
            echo       Database imported successfully!
        )
    ) else (
        echo [2/4] Database 'lead_management' already exists. Skipping import.
    )
) else (
    echo [2/4] Skipping DB check (mysql.exe not found in default XAMPP path).
)

:: 3. Start Backend (CodeIgniter 4)
echo [3/4] Starting Backend API on http://localhost:8081 ...
start "LMS - Backend (CI4)" /D "%PROJECT_DIR%\backend" cmd /k "php spark serve --port 8081"

:: 4. Start Frontend (React Vite)
echo [4/4] Starting Frontend UI on http://localhost:5173 ...
start "LMS - Frontend (React)" /D "%PROJECT_DIR%\frontend" cmd /k "npm run dev"

:: Wait briefly and open browser
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo ========================================================
echo   All services started!
echo   Frontend : http://localhost:5173
echo   Backend  : http://localhost:8081/api
echo.
echo   Demo Logins:
echo     Admin  : admin@example.com  /  Admin@123
echo     User   : rahul@example.com  /  User@123
echo.
echo   To stop everything later, double-click stop.bat
echo ========================================================
echo.
pause
