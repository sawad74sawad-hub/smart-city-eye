@echo off
chcp 65001 > nul
echo ========================================================
echo   Smart City Eye - عين المدينة الذكية
echo   تشغيل منظومة المشروع في المتصفح...
echo   1. الصفحة الرئيسية: index.html
echo   2. بوابة المواطن: citizen/login.html
echo   3. البوابة الحكومية: gov/login.html
echo ========================================================
start "" "%~dp0index.html"
exit
