@echo off
chcp 949 >nul
title HostScanWeb autostart - uninstall
set "SRC=%~dp0"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"

echo [1/2] Removing autostart launcher from Startup folder...
if exist "%STARTUP%\HostScanWeb-autostart.vbs" del "%STARTUP%\HostScanWeb-autostart.vbs"
echo   -^> removed

echo [2/2] Stopping running watchdog and server...
powershell -NoProfile -ExecutionPolicy Bypass -File "%SRC%stop.ps1"

echo.
echo Autostart removed.
pause
