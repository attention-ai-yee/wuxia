@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动《剑隐千山 · 青溪直战》2D无缝自然战斗版...
start "" "http://127.0.0.1:5173"
node server.mjs
pause
