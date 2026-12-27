@echo off
setlocal
title Bazaraa - Local Launcher
pushd "%~dp0" || goto :badFolder

echo =============================================
echo       BAZARAA - Toyota Parts
echo =============================================
echo.

if not exist "package.json" goto :badProject
if not exist "package-lock.json" goto :badProject

where node.exe >nul 2>&1 || goto :missingNode
where npm.cmd >nul 2>&1 || goto :missingNpm

node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit((major===20 && minor>=19) || (major===22 && minor>=12) || major>22 ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto :oldNode

echo Node.js version:
node --version
echo npm version:
call npm.cmd --version
if errorlevel 1 goto :missingNpm
echo.

echo Checking project dependencies...
if not exist "node_modules\.bin\vite.cmd" goto :install
call npm.cmd ls --all >nul 2>&1
if errorlevel 1 goto :install
echo Dependencies are already installed.
goto :launch

:install
echo Installing required dependencies. Internet access is required.
call npm.cmd ci
if errorlevel 1 goto :installFailed
if not exist "node_modules\.bin\vite.cmd" goto :installFailed

:launch
echo.
echo Starting Bazaraa in your default browser...
echo Keep this window open while using the application.
echo Press Ctrl+C to stop the server.
echo.
call npm.cmd run dev -- --host 127.0.0.1 --open
if errorlevel 1 goto :launchFailed
popd
exit /b 0

:badFolder
echo ERROR: Cannot open the project folder.
pause
exit /b 1

:badProject
echo ERROR: package.json or package-lock.json is missing.
echo Extract the complete project and run Start.bat from its root folder.
goto :failed

:missingNode
echo ERROR: Node.js is not installed or is not on PATH.
echo Install Node.js 24 LTS from https://nodejs.org/en/download
echo Then close this window and double-click Start.bat again.
goto :failed

:missingNpm
echo ERROR: npm is missing or cannot be started.
echo Reinstall Node.js 24 LTS with npm from https://nodejs.org/en/download
goto :failed

:oldNode
echo ERROR: This Node.js version is not supported by Vite.
node --version
echo Recommended: Node.js 24 LTS. Supported: 20.19+ in Node 20, or 22.12+.
echo Download: https://nodejs.org/en/download
goto :failed

:installFailed
echo.
echo ERROR: Dependencies could not be installed.
echo Check your internet connection and close any running Vite/Node.js
echo windows for this project, then double-click Start.bat again.
goto :failed

:launchFailed
echo.
echo ERROR: The development server could not start.
echo If Vite reports that this project is already running, use its
echo displayed URL or stop the existing server before trying again.
goto :failed

:failed
echo.
pause
popd
exit /b 1
