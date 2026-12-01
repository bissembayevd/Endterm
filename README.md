# CS2 ARENA

Учебный проект — портал о Counter-Strike 2: новости, команды, игроки, матчи и турниры. После входа пользователь собирает свои составы (Rosters) и видит статистику на Dashboard.

- **Сайт:** https://bissembayevd.github.io/Endterm/
- **API:** https://cs2-arena-endterm-api.onrender.com ([Swagger /docs](https://cs2-arena-endterm-api.onrender.com/docs))
- **Midterm-версия:** [репозиторий](https://github.com/bissembayevd/React), [сайт](https://bissembayevd.github.io/React/)

**Стек:** React 19, Vite, React Router (HashRouter), Firebase Auth · FastAPI, SQLAlchemy, Alembic, PostgreSQL · GitHub Pages + Render.

## Функции

- Публичный каталог: игроки, Free Agents, команды, матчи, турниры, новости, страницы About и 404.
- **Серверный** поиск, фильтры, сортировка и пагинация. Параметры хранятся в URL, поиск с debounce.
- Регистрация и вход через Firebase. Защищённые страницы Dashboard, Profile, My Rosters с возвратом на исходную страницу после входа.
- **Составы (CRUD):** создание, переименование, удаление. Каждый состав принадлежит одному аккаунту.
- **Бизнес-операция:** добавление игрока в состав — максимум 5 игроков, без повторов. Проверяется на клиенте и на сервере.
- Dashboard со статистикой и профиль с личной активностью.
- **PWA:** установка, кэш оболочки, network-first для API, офлайн-страница и индикатор Offline.

## Midterm → Endterm

| | Midterm | Endterm |
|---|---|---|
| База | SQLite | PostgreSQL + миграции Alembic |
| Авторизация | Нет | Firebase, проверка ID-токена на сервере |
| Фильтрация | В браузере | На сервере, параметры в URL |
| Запись данных | Публичная форма Add Player без входа | Каталог только для чтения, пользователь меняет только свои составы |
| Составы, Dashboard, профиль | Нет | Есть |
| PWA | Нет | Manifest, service worker, офлайн |
| Качество | 22 + 22 теста | 35 + 33 теста, ESLint |

Форма Add Player убрана, потому что любой посетитель мог менять общий каталог без входа.

## Архитектура

- `src/pages/` — только отображение.
- `src/services/` — запросы и бизнес-логика: `api.js` (с JSDoc-моделями), `rosters.js`, `firebase.js`.
- `src/hooks/` — состояние загрузки и логика: `useApiResource`, `useRosters`, `useRoster`, `useDirectoryQuery`, `useDebouncedEffect`.
- `AuthContext` — текущий пользователь. `RequireAuth` — защита маршрутов.
- Бэкенд отдаёт пользователю только его составы, uid берётся из проверенного токена.

## Локальный запуск

Нужны Node.js 22.12+ и Python 3.12+.

**Бэкенд, быстрый вариант без PostgreSQL** (из папки `backend`). Без `DATABASE_URL` FastAPI создаёт SQLite-файл `backend/arena.db` и заполняет его из `app/seed_data.json`:

```powershell
py -3 -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt
$env:FIREBASE_PROJECT_ID = 'cs2-arena'
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Бэкенд с PostgreSQL** (как на Render). Нужны пустая база `cs2_arena_endterm` и `.venv` из предыдущего шага. Импорт берёт данные из `backend/arena.db`, которого нет в git:

```powershell
$env:DATABASE_URL = 'postgresql+psycopg://cs2_arena_app@127.0.0.1:5432/cs2_arena_endterm'
$env:PGPASSWORD = Read-Host 'Пароль базы'
$env:FIREBASE_PROJECT_ID = 'cs2-arena'
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m app.import_sqlite
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Фронтенд** (из корня): скопируйте `.env.example` в `.env.local`, заполните `VITE_FIREBASE_*`, затем:

```powershell
npm ci
npm run dev
```

Сайт откроется на http://localhost:5173/Endterm/.

## Переменные окружения

| Переменная | Где | Назначение |
|---|---|---|
| `VITE_API_BASE_URL` | фронтенд | Адрес API без `/api` |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | фронтенд | Публичная конфигурация Firebase Web app |
| `VITE_BASE_PATH` | фронтенд | Путь сайта, по умолчанию `/Endterm/` |
| `DATABASE_URL` | бэкенд | PostgreSQL; если не задан — локальная SQLite |
| `FIREBASE_PROJECT_ID` | бэкенд | Проект Firebase для проверки ID-токенов |
| `CORS_ORIGINS` | бэкенд | Разрешённые адреса фронтенда через запятую |
| `APP_ENV` | бэкенд | `production` на Render: требует PostgreSQL, явный CORS и облачный Firebase |

Примеры — в [`.env.example`](.env.example). Секреты (пароли, строки подключения) в репозиторий не добавляются.

## Проверка

```sh
npm run lint
npm test
npm run build
```

`npm test` сам поднимает временный FastAPI на SQLite, поэтому нужен готовый `backend/.venv`.

Бэкенд:

```powershell
cd backend
.venv/Scripts/python.exe -m pip install pytest
.venv/Scripts/python.exe -m pytest -q
```

## API (основное)

| Маршрут | Назначение |
|---|---|
| `GET /api/health` | Проверка доступности |
| `GET /api/players/directory` | Каталог игроков: `q`, `country`, `team`, `role`, `status`, `age`, `sort`, `page`, `pageSize` |
| `GET /api/players/directory/options` | Значения для фильтров (`?status=free-agent` — только страны и роли свободных игроков) |
| `GET /api/teams/directory`, `/api/matches/directory`, `/api/tournaments/directory` | Те же каталоги для команд, матчей, турниров |
| `GET /api/me` | Данные пользователя из Firebase-токена |
| `/api/rosters`, `/api/rosters/{id}`, `/api/rosters/{id}/members` | CRUD составов и участников (нужен `Authorization: Bearer <token>`) |

Полный список — в [Swagger](https://cs2-arena-endterm-api.onrender.com/docs).

## Деплой

| Часть | Где |
|---|---|
| Фронтенд | GitHub Pages, workflow **Deploy Endterm frontend to GitHub Pages** (запуск вручную, `VITE_*` из GitHub Variables) |
| API | Render free, [`render.yaml`](render.yaml); миграции применяются при старте |
| База | Render PostgreSQL free, внешний доступ закрыт |
| Авторизация | Firebase, домен `bissembayevd.github.io` в Authorized domains |

Бесплатный план Render: сервис засыпает после ~15 минут (первый запрос ~1 минута), база удаляется через 30 дней.

**Восстановление базы.** Создайте базу заново через Blueprint, временно добавьте свой IP в **Access Control**, скопируйте **External Database URL** и запустите из корня в отдельном окне PowerShell:

```powershell
$env:RENDER_DB_URL = Read-Host 'External Database URL'
backend/.venv/Scripts/python.exe -I scripts/cloud_import.py
Remove-Item Env:RENDER_DB_URL
```

Скрипт читает `backend/arena.db` (не хранится в git). Ожидается 153 / 24 / 40 / 12 / 30 записей. После импорта уберите IP из Access Control.

---

Новости, рейтинги и результаты — учебные примеры, а не актуальная статистика.
