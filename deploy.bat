@echo off
chcp 65001 >nul
echo ===================================================
echo   正在將最新修改同步到 GitHub 與你的 iPhone App...
echo ===================================================
echo.

git add .
git commit -m "Update typing app"
git push origin main

echo.
echo ===================================================
echo   ✅ 同步完成！
echo   GitHub Pages 會在 30 秒至 1 分鐘內自動更新。
echo   你的 iPhone 下次打開時會自動載入最新版本！
echo ===================================================
pause
