# CS2 ARENA

Учебный проект — портал о Counter-Strike 2. Новости, команды, игроки, матчи и турниры.

- **Сайт:** https://bissembayevd.github.io/Endterm/
- **API:** https://cs2-arena-endterm-api.onrender.com (документация: [/docs](https://cs2-arena-endterm-api.onrender.com/docs))
- **Репозиторий:** https://github.com/bissembayevd/Endterm

Frontend: React, Vite, React Router, JavaScript и CSS.
Backend: Python, FastAPI, SQLAlchemy и PostgreSQL для локального запуска.

## Реализованные функции

- Home, About и собственная страница 404. Публичные страницы команд, игроков, матчей, турниров и новостей.
- Каталог Players с серверным поиском, пятью фильтрами, сортировкой и пагинацией. Настройки сохраняются в URL. Карточка игрока и список Free Agents.
- Teams, Matches и Tournaments тоже фильтруются, сортируются и листаются на сервере; фильтры хранятся в URL.
- Signup и Login через Firebase, восстановление сессии и выход. Profile, My Rosters и Dashboard доступны после входа. Каждый состав принадлежит одному аккаунту и вмещает до пяти игроков.
- Устанавливаемая PWA с офлайн-доступом к ранее открытым страницам (главная, каталог, карточки игроков, команд, матчей и турниров), отдельной офлайн-страницей `/offline` и индикатором Offline.
- Бизнес-операция: добавление игрока в свой состав (не больше 5 игроков, без повторов). Логика составов вынесена в `services/rosters.js` и хуки `useRosters` / `useRoster`.
- Профиль показывает данные аккаунта и личную активность: число составов, назначенных игроков и ссылки на составы.

## Evolution from Midterm

Endterm — развитие midterm-проекта CS2 Arena: [репозиторий](https://github.com/bissembayevd/React), [сайт](https://bissembayevd.github.io/React/). Каталог команд, игроков, матчей, турниров и новостей перешёл из midterm. В endterm добавлены аккаунты, личные данные пользователя, серверная фильтрация и PWA.

| Пункт | Midterm | Endterm |
|---|---|---|
| Стек и страницы | React 19, Vite, React Router, FastAPI, SQLAlchemy. Главная, матчи, команды, свободные агенты, турниры, новости, детали игрока, форма Add Player | Тот же стек + Firebase Auth, Alembic, ESLint. Добавлены About, Login, Sign Up, каталог Players, Dashboard, Profile, My Rosters, Offline и отдельная страница 404. Add Player убрана (см. ниже) |
| Данные и база | Свой FastAPI с SQLite. На Render временная SQLite заново заполнялась из `restored_seed.json` при каждом деплое | Тот же API на PostgreSQL. Схема — миграции Alembic, данные импортированы один раз |
| Авторизация | Нет | Firebase Email/Password: регистрация с правилами пароля, вход, выход, восстановление сессии. FastAPI проверяет ID-токен. Dashboard, Profile и My Rosters доступны только после входа |
| Фильтрация | В браузере: страница загружала полный список и сама фильтровала, сортировала и делила его на страницы | На сервере: Players (поиск и 5 фильтров), Free Agents, Teams, Matches, Tournaments. Параметры хранятся в URL, поиск с debounce |
| Архитектура | `services/api.js`, один хук `useApiResource`, фильтрация в `utils/`, без глобального состояния | `services/` (API с JSDoc-моделями, логика составов, Firebase), отдельные хуки (`useRosters`, `useDirectoryQuery`, `useDebouncedEffect` и другие), `AuthContext` |
| Запись и CRUD | Публичная форма Add Player: `POST`/`PATCH /players` без входа | Каталог только для чтения. Пользователь создаёт, переименовывает и удаляет свои составы (Rosters) |
| Бизнес-операция | Нет | Добавление игрока в свой состав: не больше 5 игроков, без повторов. Проверка и на клиенте, и на сервере |
| Dashboard и профиль | Нет | Dashboard: 4 показателя и 2 разбивки (по заполненности — со ссылками на отфильтрованные составы, по ролям). Профиль: данные аккаунта и личная активность |
| PWA и офлайн | Нет | Manifest, свой service worker: кэш оболочки, network-first для публичного API, офлайн-страница, индикатор Offline |
| Тесты и ESLint | 22 теста фронтенда, 22 теста бэкенда, без линтера | 35 тестов фронтенда, 33 теста бэкенда, `npm run lint` |
| Деплой | GitHub Pages (`/React/`) + Render free (API с SQLite) | GitHub Pages (`/Endterm/`) + Render free (API и PostgreSQL) + Firebase Auth |

**Почему убрана форма Add Player.** В midterm любой посетитель без входа мог добавить или изменить игрока в общем каталоге. Публичная запись без входа небезопасна: изменить общие данные может кто угодно. Поэтому в endterm каталог только для чтения, а пользователь после входа меняет только свои составы. Маршруты записи в каталог остались только для локальных тестов с SQLite и на Render не подключаются.

Главные новые возможности:

- регистрация и вход через Firebase, защищённые страницы, проверка токена на сервере;
- личные составы с полным CRUD и добавлением игроков с ограничениями;
- Dashboard и профиль с личной статистикой;
- серверный поиск, фильтры, сортировка и пагинация с параметрами в URL;
- PostgreSQL с миграциями Alembic вместо SQLite;
- устанавливаемое PWA с кэшем и офлайн-страницей;
- ESLint и расширенные тесты.

## Локальный запуск с PostgreSQL

Нужны Node.js 22.12+, Python 3.12+ и локальный PostgreSQL. Один раз создайте отдельную роль и пустую базу для Endterm. Команды ниже предполагают доступ под локальной административной ролью `postgres`.

```powershell
createuser -h 127.0.0.1 -U postgres --pwprompt cs2_arena_app
createdb -h 127.0.0.1 -U postgres -O cs2_arena_app cs2_arena_endterm
```

Если используете Docker вместо локального сервера, создайте базу и роль через контейнер с постоянным томом. Используйте PowerShell 7. Пароль вводится скрыто и передаётся контейнеру из окружения.

```powershell
$env:POSTGRES_PASSWORD = Read-Host -MaskInput 'Пароль базы Endterm'
docker run -d --name cs2-endterm-postgres -p 127.0.0.1:5432:5432 -v cs2-endterm-pgdata:/var/lib/postgresql/data --env POSTGRES_USER=cs2_arena_app --env POSTGRES_DB=cs2_arena_endterm --env POSTGRES_PASSWORD postgres:16
Remove-Item Env:POSTGRES_PASSWORD
docker exec cs2-endterm-postgres pg_isready -U cs2_arena_app -d cs2_arena_endterm
```

Из корня проекта в PowerShell 7. Оставьте пароль только в окружении локального процесса.

```powershell
cd backend
py -3 -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt
$env:DATABASE_URL = 'postgresql+psycopg://cs2_arena_app@127.0.0.1:5432/cs2_arena_endterm'
$env:PGPASSWORD = Read-Host -MaskInput 'Пароль базы Endterm'
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m app.import_sqlite
.venv/Scripts/python.exe -m app.import_sqlite --verify-only
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Если используется локальный файл паролей libpq, вместо `PGPASSWORD` задайте `PGPASSFILE` абсолютным путём к нему. Файл `.env.pgpass` исключён из Git.

Импорт читает `backend/arena.db` в режиме только чтения, сохраняет все поля и ID, сверяет записи и связи до фиксации транзакции. Если в одной из целевых таблиц уже есть записи, команда прерывается. Для повторной сверки, в том числе после перезапуска API, используйте `--verify-only`. PostgreSQL получает схему из Alembic. При старте FastAPI с PostgreSQL автосоздание таблиц и seed отключены.

В другом терминале из корня проекта:

```powershell
npm ci
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
npm run dev
```

Откройте [список свободных агентов](http://127.0.0.1:5173/Endterm/#/free-agents) или [документацию API](http://127.0.0.1:8000/docs).

## Вход и профиль

1. В отдельном проекте Firebase откройте **Authentication → Sign-in method**, включите **Email/Password** и сохраните. В **Authentication → Settings → Password policy** задайте режим **Require**, минимум 8 символов, цифру и специальный символ.
2. В **Project settings → General → Your apps** зарегистрируйте Web app. Скопируйте четыре значения `VITE_FIREBASE_*` из Web SDK config в локальный файл `.env.local` рядом с `.env.example` и перезапустите Vite.
3. В **Project settings → Service accounts** настройте Application Default Credentials. Для локального запуска с JSON-ключом храните его за пределами Endterm. Перед запуском FastAPI задайте `FIREBASE_PROJECT_ID` и `GOOGLE_APPLICATION_CREDENTIALS` в том же терминале.

```powershell
$env:FIREBASE_PROJECT_ID = 'your-firebase-project-id'
$env:GOOGLE_APPLICATION_CREDENTIALS = 'C:/path/outside/Endterm/firebase-admin.json'
```

Профиль получает email и UID через `GET /api/me` с Firebase ID-токеном. Настройки PostgreSQL при этом остаются теми же. Публичный каталог доступен гостям.

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `VITE_BASE_PATH` | Путь фронтенда. Локально по умолчанию `/Endterm/`, в GitHub Actions берётся из настроек Pages. |
| `VITE_API_BASE_URL` | Адрес FastAPI без `/api`. Для production-сборки задаётся перед `npm run build`. |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | Публичная конфигурация веб-приложения Firebase. |
| `APP_ENV` | На Render задано `production`. Требует PostgreSQL, явный CORS и облачный проект Firebase. |
| `DATABASE_URL` | Подключение SQLAlchemy к PostgreSQL. |
| `PGPASSWORD` или `PGPASSFILE` | Пароль PostgreSQL в окружении процесса или путь к локальному файлу паролей. |
| `CORS_ORIGINS` | Разрешённые адреса фронтенда через запятую. Для Vite dev по умолчанию разрешён порт 5173. |
| `FIREBASE_PROJECT_ID` | Проект Firebase. Для проверки ID-токенов достаточно его, JSON сервисного аккаунта не нужен. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Необязательно. Путь к серверному JSON, если понадобятся другие операции Firebase Admin. На Render не задаётся. |
| `VITE_FIREBASE_AUTH_EMULATOR_URL`, `FIREBASE_AUTH_EMULATOR_HOST` | Опциональные адреса локального Auth Emulator для проекта с префиксом `demo-`. Первый адрес с `http://`, второй без схемы. |

Пример находится в [`.env.example`](.env.example). Серверный JSON храните за пределами проекта.

## API

Локальная документация [Swagger UI](http://127.0.0.1:8000/docs) и [OpenAPI JSON](http://127.0.0.1:8000/openapi.json).

| Маршрут | Назначение |
|---|---|
| `GET /api/health` | Проверка доступности API. |
| `GET /api/players/directory` | Поиск и фильтрация всего каталога. Параметры `q`, `country`, `team`, `role`, `status`, `age`, `sort`, `page`, `pageSize`. Ответ содержит `items`, `total`, `page` и `pageSize`. |
| `GET /api/players/directory/options` | Опции фильтров из каталога. С `?status=free-agent` — только страны и роли, где есть свободные игроки. |
| `GET /api/players/{id}` | Карточка игрока. `GET /api/players` возвращает полный массив. Публичный каталог доступен только для чтения. |
| `GET /api/teams/directory` | Команды постранично. Параметры `q`, `country`, `sort` (`ranking`, `name-asc`, `name-desc`), `page`, `pageSize`. `GET /api/teams/directory/options` — список стран. |
| `GET /api/matches/directory` | Матчи постранично. Параметры `status` (`upcoming`, `completed`), `tournament`, `team`, `sort` (`date-asc`, `date-desc`), `page`, `pageSize`. |
| `GET /api/tournaments/directory` | Турниры постранично. Параметры `status`, `sort` (`date-asc`, `date-desc`, `prize-desc`), `page`, `pageSize`. |
| `GET /api/teams`, `/api/news`, `/api/matches`, `/api/tournaments` и `/{id}` | Полные списки для главной страницы и справочников, карточки по ID. |
| `GET /api/me` | UID и email из проверенного Firebase ID-токена. |
| `GET, POST /api/rosters`; `GET, PATCH, DELETE /api/rosters/{id}` | Список и управление составами текущего пользователя. |
| `POST /api/rosters/{id}/members`; `DELETE /api/rosters/{id}/members/{playerId}` | Добавление и удаление участника. |

Запись в каталог нужна локальным тестам с SQLite. Маршруты записи выключены по умолчанию и включаются только при `APP_ENV=local`, `ENABLE_LOCAL_PLAYER_WRITES=1`, использовании SQLite и запросах с loopback. Для такого запуска привязывайте Uvicorn к `127.0.0.1`. На Render маршруты записи в каталог отсутствуют.

Для профиля и составов передавайте `Authorization: Bearer <Firebase ID token>`. Пример выборки каталога: `/api/players/directory?status=free-agent&sort=rating-desc&page=1&pageSize=20`.

## PWA и офлайн-режим

Для локальной проверки production-сборки добавьте `http://127.0.0.1:4173` в `CORS_ORIGINS` при запуске FastAPI, затем выполните из корня:

```powershell
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
npm run build
npm run preview -- --host 127.0.0.1
```

Откройте `http://127.0.0.1:4173/Endterm/#/players`, дождитесь активации Service Worker и откройте каталог с нужными фильтрами и карточки, которые хотите читать офлайн. Установка доступна из меню браузера, поддерживающего PWA.

При сборке Vite формирует список файлов для предварительного кеширования, включая HTML, JS и CSS-чанки, manifest, иконки и изображения-заглушки. Service Worker обслуживает оболочку в пределах `/Endterm/`; HashRouter сохраняет маршрут при перезагрузке. Посещённые локальные изображения кешируются при загрузке.

Для публичных GET каталога и карточек Service Worker сначала запрашивает сеть. При сбое он берёт ранее сохранённый успешный ответ по полному URL с query-параметрами. Если ответа нет, приложение показывает офлайн-страницу с повтором запроса. Приватные API, Firebase Auth, запросы с Authorization и операции записи проходят мимо Cache Storage.

Имя кеша включает хеш сборки. После активации новой версии удаляются старые кеши CS2 Arena в её области действия. Пока открыты вкладки со старой версией, они продолжают пользоваться своей оболочкой. Для обновления закройте все вкладки приложения и откройте его снова.

## Проверка

```sh
npm run lint
npm test
npm run build
```

Из папки `backend` выполните `.venv/Scripts/python.exe -m pytest -q` (pytest ставится отдельно: `.venv/Scripts/python.exe -m pip install pytest`) или `.venv/Scripts/python.exe -m unittest discover -s tests`.

## Deployment

| Часть | Где работает | Как обновляется |
|---|---|---|
| Фронтенд (React + Vite, PWA) | GitHub Pages: https://bissembayevd.github.io/Endterm/ | Вручную: Actions → **Deploy Endterm frontend to GitHub Pages** → Run workflow. Сборка берёт `VITE_*` из GitHub Variables. |
| API (FastAPI) | Render, бесплатный веб-сервис: https://cs2-arena-endterm-api.onrender.com | Вручную: **Manual Deploy** в Render. При старте `alembic upgrade head` применяет новые миграции. |
| База данных (PostgreSQL) | Render, бесплатная база | Схема — миграции Alembic, данные — один раз через `scripts/cloud_import.py`. Внешний доступ закрыт. |
| Авторизация | Firebase Authentication (Email/Password), проект `cs2-arena` | Домен `bissembayevd.github.io` добавлен в Authorized domains. API проверяет ID-токены по `FIREBASE_PROJECT_ID`. |

Ограничения бесплатного плана Render:

- **Сон после ~15 минут без запросов.** Первый запрос после сна выполняется около минуты, пока сервис просыпается. Перед демонстрацией откройте сайт или `/api/health` заранее.
- **Бесплатная PostgreSQL удаляется через 30 дней после создания** (точная дата на странице базы). После этого создайте новую базу через Blueprint, дождитесь первого запуска API и повторите импорт данных (шаг 4 ниже).

## Отдельная публикация Endterm

1. **GitHub.** Создайте отдельный репозиторий `Endterm` и привяжите к нему локальный проект. В **Settings → Pages** выберите **GitHub Actions**. После загрузки кода запуск workflow **Deploy Endterm frontend to GitHub Pages** выполняется вручную. Workflow берёт путь сайта из Pages, включая `/` для корневого сайта. Для репозитория `Endterm` используйте origin `https://bissembayevd.github.io` в CORS, без `/Endterm/` и завершающего слеша.
2. **Firebase Console.** В отдельном облачном проекте включите Email/Password, настройте политику пароля из раздела «Вход и профиль» и зарегистрируйте Web app. В **Authentication → Settings → Authorized domains** добавьте hostname GitHub Pages, например `bissembayevd.github.io`, без протокола и пути. В GitHub задайте переменные `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` и `VITE_FIREBASE_APP_ID` по конфигурации этого Web app. Это публичные параметры. JSON сервисного аккаунта на фронтенд не передаётся.
3. **Render (бесплатный план).** В Render нажмите **New → Blueprint** и выберите репозиторий Endterm. Файл [`render.yaml`](render.yaml) создаст два ресурса в регионе Frankfurt:
   - бесплатную PostgreSQL `cs2-arena-endterm-db`; `DATABASE_URL` подставляется в сервис автоматически;
   - бесплатный веб-сервис `cs2-arena-endterm-api`. На бесплатном плане нет pre-deploy команды, поэтому миграции выполняются в `startCommand`: `python -m alembic upgrade head && python -m uvicorn ...`. Повторный запуск безопасен, Alembic применяет только новые миграции.

   При создании Blueprint Render попросит значения `CORS_ORIGINS` (`https://bissembayevd.github.io`, без пути и слеша) и `FIREBASE_PROJECT_ID`. Серверный JSON Firebase не нужен: бэкенд только проверяет ID-токены, для этого достаточно ID проекта. Автодеплой выключен, новые версии запускаются кнопкой **Manual Deploy**.

   Ограничения бесплатного плана: сервис засыпает после ~15 минут без запросов, первый запрос после сна идёт около минуты. Бесплатная PostgreSQL удаляется через 30 дней после создания (срок указан на странице базы). Поэтому создавайте её ближе к защите.
4. **Импорт данных.** Первый запуск сервиса применяет миграции к пустой базе. Данные загружаются один раз из локального файла `backend/arena.db` (в git его нет, он хранится только у автора проекта). По умолчанию внешний доступ к базе закрыт (`ipAllowList: []`). Временно добавьте свой IP в **Database → Networking → Access Control** и скопируйте **External Database URL**.

Импорт выполняет [`scripts/cloud_import.py`](scripts/cloud_import.py). Команды подходят для Windows PowerShell 5.1 и PowerShell 7 (`Read-Host -MaskInput` есть только в PowerShell 7). Запускайте из корня проекта в отдельном окне PowerShell:

```powershell
$env:RENDER_DB_URL = Read-Host 'External Database URL'
backend/.venv/Scripts/python.exe -I scripts/cloud_import.py
Remove-Item Env:RENDER_DB_URL
```

Скрипт берёт URL из `RENDER_DB_URL` (если переменная не задана, спрашивает его скрытым вводом), передаёт его только дочерним процессам и нигде не печатает и не сохраняет. Он проверяет, что вставлен ровно один адрес `postgres://…`, затем по шагам: ревизия Alembic → импорт из `backend/arena.db` → сверка каждой записи и поля → подсчёт строк. При первой ошибке следующие шаги не выполняются. Введённый в `Read-Host` URL виден на экране, поэтому после импорта закройте окно PowerShell.

Ожидаются 153 игрока, 24 команды, 30 новостей, 40 матчей и 12 турниров. Если база уже содержит данные каталога, скрипт прервёт импорт. Исходную SQLite, `.env.pgpass`, серверный JSON и строки подключения с паролем не добавляйте в репозиторий. После сверки закройте внешний доступ к базе, если он больше не нужен.

5. **Проверка перед публикацией фронтенда.** Убедитесь, что API отвечает по HTTPS, каталог возвращает 153 игрока, а `GET /api/me` без токена возвращает HTTP 401. В GitHub задайте `VITE_API_BASE_URL` с адресом нового Render API без `/api`. Не задавайте `FIREBASE_AUTH_EMULATOR_HOST` на Render. Workflow явно очищает `VITE_FIREBASE_AUTH_EMULATOR_URL`, а FastAPI в `APP_ENV=production` отклоняет запуск с эмулятором или demo-проектом. На опубликованном сайте проверьте вход через облачный Firebase, CORS, изоляцию My Rosters, установку PWA и загрузку офлайн.

Часть составов взята из датированных источников HLTV. Новости, рейтинги, расписания, результаты и непроверенные данные игроков используются как учебные примеры, а не актуальная киберспортивная статистика.
