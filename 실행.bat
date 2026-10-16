@echo off
cd /d "%~dp0"
start "PF NAVER BULK 서버" node tools\serve.mjs
timeout /t 2 /nobreak >nul
start "" http://localhost:8765/
