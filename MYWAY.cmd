@echo off
setlocal
title MY WAY - localhost:8787
pushd "%~dp0worker" || exit /b 1
node start-local.mjs
if errorlevel 1 pause
popd
