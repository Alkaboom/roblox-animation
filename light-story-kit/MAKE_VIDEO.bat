@echo off
cd /d "%~dp0"
echo Making the Light video with the new hair and faces...
node tools\make_video.mjs
echo.
pause
