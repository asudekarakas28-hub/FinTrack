@echo off
cd /d "%~dp0"
title FinTrack Baslatici
color 0B
echo ========================================================
echo   FinTrack - Akilli Bütçe ve Tasarruf Sistemi Baslatiliyor
echo ========================================================
echo.
echo [1/2] Sunucu ve veri tabani baglantisi baslatiliyor...
echo       (Lütfen acilacak olan siyah sunucu penceresini kapatmayin)
echo.

:: Node.js sunucusunu ayri bir pencerede baslat
start "FinTrack Sunucu Loglari" cmd /k "npm run dev"

:: Veri tabanina baglanabilmesi icin 3 saniye bekle
timeout /t 3 /nobreak > NUL

echo.
echo [2/2] FinTrack arayüzü tarayicida aciliyor...
start http://localhost:5000

echo.
echo ========================================================
echo   Islem Tamam! FinTrack su an tarayicinizda aktif.
echo   Sunucuyu kapatmak icin acilan diger siyah pencereyi
echo   kapatabilir veya Ctrl+C tuşlarina basabilirsiniz.
echo ========================================================
echo.
pause
