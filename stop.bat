@echo off
title Lead Management System - Stopper
echo ========================================================
echo   Stopping Lead Management System...
echo ========================================================
echo.

echo [1/3] Closing Frontend (React) window...
taskkill /FI "WINDOWTITLE eq LMS - Frontend (React)*" /T /F >nul 2>&1

echo [2/3] Closing Backend (CI4) window...
taskkill /FI "WINDOWTITLE eq LMS - Backend (CI4)*" /T /F >nul 2>&1

echo [3/3] Stopping MySQL...
if exist "C:\xampp\mysql\bin\mysqladmin.exe" (
    "C:\xampp\mysql\bin\mysqladmin.exe" -u root shutdown >nul 2>&1
)
taskkill /FI "WINDOWTITLE eq LMS - MySQL*" /T /F >nul 2>&1

echo.
echo Done! All LMS services have been stopped.
timeout /t 2 /nobreak >nul
