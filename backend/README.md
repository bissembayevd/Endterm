# CS2 ARENA FastAPI backend

Python 3.12+, FastAPI, SQLAlchemy 2, Pydantic 2, Uvicorn, and PostgreSQL or SQLite. No external esports API, authentication, containers, or deployment is included.

## Run locally

Follow the [PostgreSQL setup, Alembic migration, and SQLite import commands](../README.md#локальный-запуск-с-postgresql) in the root README. Open [API documentation](http://127.0.0.1:8000/docs) or [health](http://127.0.0.1:8000/api/health).

## Configuration

- `DATABASE_URL`: SQLAlchemy URL such as `postgresql+psycopg://cs2_arena_app@127.0.0.1:5432/cs2_arena_endterm`. PostgreSQL uses Alembic for schema creation and skips startup seeding. Without a URL, the legacy SQLite mode uses the absolute path to `backend/arena.db` and retains startup table creation and seeding. SQLite foreign keys are enabled for each connection.
- `CORS_ORIGINS`: comma-separated **explicit** frontend origins. Defaults to `http://127.0.0.1:5173,http://localhost:5173`. Change it if Vite uses another port. Wildcard `*` is rejected. The API accepts GET/POST/PATCH/DELETE and the Content-Type and Authorization headers through CORS; credentials are not enabled.

Set backend environment variables in the launching shell (the backend does not read the frontend `.env`):

```powershell
$env:CORS_ORIGINS = 'https://your-frontend.example'
$env:DATABASE_URL = 'sqlite:///C:/absolute/path/to/arena.db'
```

These are configuration examples only; nothing has been deployed.

## Structure and data flow

- `app/main.py`: application factory, startup lifespan, CORS, and error responses.
- `app/database.py`: engine, foreign-key configuration, and per-request session factory.
- `app/models.py`: five SQLAlchemy tables and the player-to-team relationship.
- `app/schemas.py`: Pydantic creation/response models. Responses retain the existing camelCase JSON fields.
- `app/routers/api.py`: GET endpoints, player creation, transactions, and 404/409 responses.
- `app/seed.py`: seed validation and idempotent, insert-only seeding.
- `app/seed_data.json`: exact exported initial demo data, including stable IDs and ISO strings.
- `tests/test_api.py`: tests with temporary SQLite files and FastAPI TestClient.

The flow is React → centralized fetch service → FastAPI validation/router → SQLAlchemy session → database. Responses pass through Pydantic before React receives them. Team `playerIds` is derived from player foreign keys, avoiding a duplicated database roster array.

## Endpoints

| Collection | List | Detail | Creation |
| --- | --- | --- | --- |
| Players | GET `/api/players` | GET `/api/players/{id}` | POST `/api/players` |
| Teams | GET `/api/teams` | GET `/api/teams/{id}` | — |
| News | GET `/api/news` | GET `/api/news/{id}` | — |
| Matches | GET `/api/matches` | GET `/api/matches/{id}` | — |
| Tournaments | GET `/api/tournaments` | GET `/api/tournaments/{id}` | — |

Lists return arrays and details return objects, preserving the original API shapes. GET succeeds with 200; creation returns 201; missing IDs return 404; duplicate nicknames return 409; invalid requests return 422; database failures return 503. Errors have `detail.code` and `detail.message`; validation also includes `detail.errors` with field/message pairs.

Player creation requires nickname, firstName, lastName, nationality, integer age 16–45, supported role, and finite numeric rating 0–3. Text is trimmed and limited to 80 characters. Nickname uniqueness uses a casefolded database key plus a unique constraint, including concurrent requests. New players always have `status: "free-agent"`, `teamId: null`, a generated UUID-based ID, and the bundled placeholder image. Attempts to create active players or choose a team are rejected. Extra request fields are rejected.

## Seeding and persistence

An empty database receives 150 players (120 active / 30 free agents), 24 teams, 30 articles, 40 matches, and 12 tournaments. Each initial team has exactly five active players. Seed validation checks unique IDs, nicknames, counts, and reciprocal relationships. Foreign keys and check constraints protect persisted relationships and match/player status invariants.

In legacy SQLite mode, startup creates missing tables and inserts seed IDs that do not exist. It never resets tables, updates an existing row, overwrites a custom edit, or deletes a newly created player. Seeding runs in one transaction. New players live in SQLite and survive browser refresh, backend restart, and use from another browser connected to this backend. Database files and virtual environments are ignored by Git. Back up `arena.db` to retain development additions.

All rosters, identities, scores, schedules, rankings, stories, and tournament/prize details remain clearly labeled **fictional demo data**. The serialized initial records are identical to the previous simulated datasets. Local image paths resolve in the frontend, which already serves the bundled assets.

Old browser records under `cs2-arena:added-players:v1` are left untouched, but are no longer read, merged, or used as a fallback. They are not automatically uploaded to the backend. The seed migration includes the 150 initial records only; legacy browser-only additions are kept in browser storage. No browser storage is cleared.

## Tests

From `backend`:

```powershell
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

These tests use fresh temporary databases and check every list/detail record against the exported snapshot, five-player rosters, free agents, foreign keys, creation, validation boundaries, duplicate nicknames, 404s, CORS, and restarting the app against the same file while preserving a created player and edited team record.

From the project root:

```powershell
npm test
npm run build
```

Each Node test file launches its own temporary FastAPI server on an available port. No development database or browser storage is modified. Python is resolved from `backend/.venv`; optionally set `PYTHON_EXECUTABLE` to a different configured interpreter. Tests cover HTTP compatibility/errors/cancellation, directory controls, forms, homepage selections, and relationships.

The backend follows FastAPI's documented [lifespan startup pattern](https://fastapi.tiangolo.com/advanced/events/) and [explicit-origin CORS configuration](https://fastapi.tiangolo.com/tutorial/cors/).

## Visual assets

app/media.py selects local artwork only when serializing legacy placeholder URLs. ORM records and seed values are unchanged, and custom image paths are preserved. See ../VISUAL_ASSETS.md and the frontend footer credits for sources, licenses, and fallback behavior. The response field names and endpoint shapes remain the same.



## Phase 6B content migration (applied)

Search has been removed only from Matches and Tournaments; their filters, sorting, tabs and pagination remain. Free agents use a uniform question-mark fallback. The verified roster/photo changes are prepared as an explicit data migration, never run during startup. The approved 60-row migration has been applied to the existing database after backup and exact dry-run verification. All 31 free agents are preserved. Results are recorded in backend/reports/phase6b-verification.json.

See [the complete review report](reports/PHASE6B_REVIEW.md) for all proposed changes, sources, asset licenses, dry-run/apply commands and test results. Review the JSON dry run before explicitly approving application. The migration creates a backup and audit log and preserves all saved free agents. No schema change is required.

## Partial player updates

### SQLite locking

SQLite allows one writer at a time. Connections wait up to 15 seconds for a short write lock. If it remains locked, write requests return HTTP 503 with `DATABASE_BUSY` and `Retry-After: 2`; retry after releasing the blocking transaction. In WebStorm's database editor, commit intentional edits or roll back unwanted pending changes, then disconnect the database session if needed. Do not delete SQLite journal files or recreate the database to clear a lock. A timeout cannot release a transaction held by another application.

Catalog writes are disabled by default and absent in production. The legacy
`POST /api/players` and `PATCH /api/players/{id}` are retained for isolated SQLite
tests. They require `APP_ENV=local`, `ENABLE_LOCAL_PLAYER_WRITES=1`, SQLite and a
loopback client. The frontend has no catalog editing form.
