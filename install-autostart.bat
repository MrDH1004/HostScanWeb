@echo off
chcp 949 >nul
title HostScanWeb autostart - install
set "SRC=%~dp0"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"

echo [1/2] Registering autostart launcher into Startup folder...
copy /Y "%SRC%HostScanWeb-autostart.vbs" "%STARTUP%\HostScanWeb-autostart.vbs" >nul
if errorlevel 1 ( echo   FAILED & pause & exit /b 1 )
echo   -^> "%STARTUP%\HostScanWeb-autostart.vbs"

echo [2/2] Starting watchdog now...
start "" wscript.exe "%SRC%run-hidden.vbs"

echo.
echo Done. It will auto-start on every logon; the watchdog restarts the server if it dies.
echo Dashboard: http://localhost:6326
echo Log:       %SRC%logs\watchdog.log
pause
