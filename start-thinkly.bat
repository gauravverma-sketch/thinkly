@echo off
REM Thinkly one-click setup and start for Windows.
REM Double-click this file. It installs packages, builds the app and starts the server.

cd /d "%~dp0"
title Thinkly

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js install nahi hai.
  echo Pehle https://nodejs.org se LTS version install karein, phir ye file dobara chalayen.
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Packages install ho rahe hain... ^(pehli baar mein kuch minute lag sakte hain^)
  call npm install
  if errorlevel 1 goto :fail
)

echo App build ho rahi hai...
call npm run build
if errorlevel 1 goto :fail

if "%ANTHROPIC_API_KEY%"=="" (
  set /p ANTHROPIC_API_KEY=Anthropic API key paste karein ^(phir Enter^):
)

echo.
echo Computer ka IP address (phone par isi se kholein, port 8787):
ipconfig | findstr /R /C:"IPv4"
echo.
echo Thinkly chal raha hai. Band karne ke liye ye window close karein.
echo.
call npm run server
pause
exit /b 0

:fail
echo.
echo Kuch galat ho gaya. Upar ka error message bhejein.
pause
exit /b 1
