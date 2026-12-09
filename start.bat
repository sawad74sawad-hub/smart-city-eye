@echo off
chcp 65001 > nul
cd /d "%~dp0"
set PORT=5500
echo ========================================================
echo   Smart City Eye - عين المدينة الذكية
echo   تشغيل خادم محلي صغير (ضروري لعمل GPS والكاميرا والخرائط)
echo ========================================================

where python >nul 2>&1
if %errorlevel%==0 ( start "Smart City Eye Server" /min python -m http.server %PORT% --bind 127.0.0.1 & goto open )
where py >nul 2>&1
if %errorlevel%==0 ( start "Smart City Eye Server" /min py -m http.server %PORT% --bind 127.0.0.1 & goto open )
where npx >nul 2>&1
if %errorlevel%==0 ( start "Smart City Eye Server" /min npx --yes serve -l %PORT% . & goto open )

echo.
echo تعذر العثور على Python أو Node.js على هذا الجهاز.
echo سيتم فتح الموقع مباشرة، لكن GPS والكاميرا قد لا تعمل بهذه الطريقة.
echo للحل: ثبّت Python من python.org ثم أعد تشغيل هذا الملف.
echo.
start "" "%~dp0index.html"
pause
exit /b

:open
timeout /t 2 >nul
start "" "http://localhost:%PORT%/index.html"
echo تم التشغيل على: http://localhost:%PORT%/index.html
echo لإيقاف الخادم أغلق نافذة "Smart City Eye Server" المصغّرة.
timeout /t 4 >nul
exit /b
