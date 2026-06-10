@echo off
chcp 65001 > nul
echo ==================================================
echo         DD English Studio - Starter
echo ==================================================
echo.
pushd "%~dp0"
echo Directory: %CD%
echo.
echo Starting development server...
npm run dev -- --open
popd
exit
