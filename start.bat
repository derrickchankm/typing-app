@echo off
chcp 65001 >nul
echo ===================================================
echo   正在啟動「倉頡打字助手」本機測試伺服器...
echo ===================================================
echo.
echo 提示：
echo 1. 語音輸入需要瀏覽器本機伺服器權限 (http://localhost:3000)
echo 2. 瀏覽器視窗將會自動打開
echo 3. 想關閉伺服器時，請直接關閉此視窗
echo.

start http://localhost:3000
python -m http.server 3000
pause
