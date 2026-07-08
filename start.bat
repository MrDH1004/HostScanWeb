@echo off
chcp 949 >nul
title HostScanWeb - 로컬 포트 대시보드
cd /d "%~dp0"
echo HostScanWeb 서버를 시작합니다...
start "" http://localhost:6326
node server.js
pause