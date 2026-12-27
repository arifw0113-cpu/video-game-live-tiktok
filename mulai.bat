@echo off
title Warung Live
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Unduh versi LTS dari https://nodejs.org lalu jalankan file ini lagi.
  pause
  exit /b 1
)
node -e "process.exit(Number(process.versions.node.split(String.fromCharCode(46))[0])>=22?0:1)"
if errorlevel 1 (
  echo Node.js di laptop ini terlalu lama. Pasang versi LTS terbaru dari https://nodejs.org
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000/panel"
node server.js
pause
