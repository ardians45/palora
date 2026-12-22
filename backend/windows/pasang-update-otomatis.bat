@echo off
REM ============================================================
REM  PALORA - Pasang update otomatis di PC gudang (sekali saja)
REM  Setelah ini PC gudang mengecek GitHub tiap 10 menit. Bila ada rilis baru:
REM  backup database -> pasang versi baru -> nyalakan lagi. Bila gagal, versi lama dikembalikan.
REM  Database (pb_data) tidak pernah diganti oleh update.
REM
REM  Cara pakai: taruh file ini di folder "windows" milik PALORA (mis. C:\PALORA\windows),
REM  lalu klik kanan -> Run as administrator.
REM  Lihat hasil    : update-palora.log di folder PALORA
REM  Hentikan       : schtasks /delete /tn "PALORA Update" /f
REM ============================================================

net session >nul 2>nul || (
  echo [X] Jalankan file ini dengan klik kanan -^> "Run as administrator".
  pause
  exit /b 1
)

REM Cari folder PALORA sendiri (file ini boleh dijalankan dari mana saja, mis. Downloads / flashdisk):
REM 1) folder induk file ini  2) pocketbase.exe yang sedang jalan  3) C:\PALORA, D:\PALORA, Desktop\PALORA, Documents\PALORA
REM (tanpa menyisir isi folder: di beberapa PC itu butuh menit-menit)
set "ROOT="
REM %%~fI = path lengkap; jangan pakai %CD% di dalam ( ) karena dibaca sebelum cd dijalankan
if exist "%~dp0..\pocketbase.exe" for %%I in ("%~dp0..") do set "ROOT=%%~fI"
if not defined ROOT for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$p = Get-Process pocketbase -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Path; if (-not $p) { $p = 'C:\PALORA','D:\PALORA',\"$env:USERPROFILE\Desktop\PALORA\",\"$env:USERPROFILE\Documents\PALORA\",'C:\Users\Public\Desktop\PALORA' | ForEach-Object { Join-Path $_ 'pocketbase.exe' } | Where-Object { Test-Path $_ } | Select-Object -First 1 }; if ($p) { Split-Path $p -Parent }"`) do set "ROOT=%%P"
if not defined ROOT (
  echo [X] Folder PALORA tidak ketemu di PC ini.
  echo     Pindahkan file ini ke folder "windows" di dalam folder PALORA, lalu jalankan lagi.
  pause
  exit /b 1
)
if not exist "%ROOT%\windows" mkdir "%ROOT%\windows"
echo [OK] Folder PALORA: %ROOT%

echo [..] Mengunduh skrip update terbaru dari GitHub...
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/ardians45/palora/main/backend/windows/update-palora.ps1' -OutFile '%ROOT%\windows\update-palora.ps1'" || (
  echo [X] Gagal mengunduh. Cek koneksi internet PC ini.
  pause
  exit /b 1
)

echo [..] Mendaftarkan "PALORA Update" di Task Scheduler (tiap 10 menit)...
schtasks /create /tn "PALORA Update" /tr "powershell -NoProfile -ExecutionPolicy Bypass -File \"%ROOT%\windows\update-palora.ps1\"" /sc minute /mo 10 /ru SYSTEM /rl HIGHEST /f >nul || (
  echo [X] Gagal mendaftarkan task.
  pause
  exit /b 1
)

echo [..] Memasang versi terbaru sekarang (server berhenti sebentar, kurang dari 1 menit)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%\windows\update-palora.ps1"

echo.
echo ============================================================
echo  Selesai. Riwayat update: %ROOT%\update-palora.log
echo  Versi terpasang        : %ROOT%\versi-terpasang.txt
echo ============================================================
pause
