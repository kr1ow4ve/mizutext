# Публикация Mizu на GitHub Pages

В репозитории уже настроен workflow `.github/workflows/deploy-pages.yml`: каждый push в `main` или `master` собирает приложение и публикует `dist`.

## Первый запуск

1. Создайте пустой репозиторий на GitHub и загрузите в него файлы проекта. Для обычного адреса `https://<логин>.github.io/<репозиторий>/` используйте любое имя репозитория. Адрес `https://<логин>.github.io/` получится, если назвать репозиторий `<логин>.github.io`.
2. В репозитории откройте **Settings → Pages → Build and deployment** и выберите **Source: GitHub Actions**.
3. Если проект использует Supabase: откройте **Settings → Secrets and variables → Actions → New repository secret** и добавьте:
   - `VITE_SUPABASE_URL` — Project URL из Supabase → Project Settings → API;
   - `VITE_SUPABASE_PUBLISHABLE_KEY` — publishable/anon ключ из того же раздела. Это публичный клиентский ключ; секретные `service_role` ключи сюда не добавляйте.
4. В Supabase откройте **Authentication → URL Configuration**. В **Site URL** укажите итоговый GitHub Pages URL и добавьте его в **Redirect URLs**. Для проекта-подпапки это `https://<логин>.github.io/<репозиторий>/`.
5. Отправьте код в ветку `main` (или `master`) либо запустите workflow вручную в **Actions → Deploy to GitHub Pages → Run workflow**.
6. Дождитесь зелёного статуса у workflow и откройте адрес, показанный в **Settings → Pages**.

GitHub Actions автоматически выбирает правильный base path для корневого репозитория `<логин>.github.io` и для репозитория проекта. GitHub Pages размещает только статические файлы: backend-функции Vercel на нём не запускаются. Supabase остаётся отдельным облачным сервисом.
