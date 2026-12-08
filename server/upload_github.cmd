```bat
@echo off
chcp 65001 >nul
title TANK PARTY - GitHub Upload

echo =====================================
echo       TANK PARTY - GITHUB UPLOAD
echo =====================================
echo.

REM Переходим из server в корень проекта
cd /d "%~dp0\.."

REM Проверяем Git
git --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Git не установлен!
    pause
    exit /b 1
)

REM Инициализация репозитория
if not exist ".git" (
    git init
)

REM Настраиваем GitHub
git remote get-url origin >nul 2>&1
if errorlevel 1 (
    git remote add origin https://github.com/sk129/TANK_GAME.git
) else (
    git remote set-url origin https://github.com/sk129/TANK_GAME.git
)

REM Добавляем все файлы проекта
git add -A

REM Создаем коммит
git commit -m "Update TANK PARTY project"

REM Основная ветка
git branch -M main

REM Отправляем на GitHub
git push -u origin main

echo.
echo =====================================
echo       UPLOAD FINISHED
echo =====================================
pause
```