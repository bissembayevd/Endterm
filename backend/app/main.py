import logging
import os
import sqlite3
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from firebase_admin import delete_app
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from .database import Base, make_engine, session_factory
from .database import database_url as configured_database_url
from .firebase_auth import firebase_identity, initialize_firebase
from .routers.api import router
from .routers.local_players import local_player_router
from .routers.rosters import router as roster_router
from .seed import seed_database


def create_app(database_url=None):
    if os.getenv('APP_ENV') == 'production':
        if not os.getenv('CORS_ORIGINS'):
            raise ValueError('Set CORS_ORIGINS to the published frontend origin.')
        database_url = configured_database_url(database_url, require_postgresql=True)
    engine = make_engine(database_url)
    sessions = session_factory(engine)

    @asynccontextmanager
    async def lifespan(app):
        app.state.firebase_app = None
        try:
            app.state.firebase_app = initialize_firebase(app)
            if engine.dialect.name == 'sqlite':
                Base.metadata.create_all(engine)
                with sessions() as session:
                    seed_database(session)
            yield
        finally:
            engine.dispose()
            if app.state.firebase_app is not None:
                delete_app(app.state.firebase_app)

    app = FastAPI(title='CS2 ARENA demo API', lifespan=lifespan)
    app.state.session_factory = sessions
    app.state.engine = engine
    origins = [value.strip() for value in os.getenv('CORS_ORIGINS', 'http://127.0.0.1:5173,http://localhost:5173').split(',') if value.strip()]
    if '*' in origins:
        raise ValueError('CORS_ORIGINS must contain explicit origins, not a wildcard.')
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=['GET', 'POST', 'PATCH', 'DELETE'], allow_headers=['Content-Type', 'Authorization'], allow_credentials=False)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request: Request, error: RequestValidationError):
        errors = [{'field': '.'.join(str(part) for part in item['loc'] if part != 'body'), 'message': item['msg']} for item in error.errors()]
        return JSONResponse(status_code=422, content={'detail': {'code': 'VALIDATION_ERROR', 'message': '; '.join(f"{item['field']}: {item['message']}" for item in errors), 'errors': errors}})

    @app.exception_handler(SQLAlchemyError)
    async def database_error(request: Request, error: SQLAlchemyError):
        original = getattr(error, 'orig', None)
        sqlite_code = getattr(original, 'sqlite_errorcode', 0)
        if isinstance(original, sqlite3.OperationalError) and sqlite_code & 255 in (sqlite3.SQLITE_BUSY, sqlite3.SQLITE_LOCKED):
            logging.warning('SQLite is busy; the request was not saved.')
            return JSONResponse(status_code=503, headers={'Retry-After': '2'}, content={'detail': {
                'code': 'DATABASE_BUSY',
                'message': 'Database is locked by another transaction. Commit or roll back pending edits in your database editor, then retry.'}})
        logging.exception('Database request failed', exc_info=error)
        return JSONResponse(status_code=503, content={'detail': {'code': 'DATABASE_ERROR', 'message': 'Database is unavailable. Please try again.'}})

    @app.get('/api/health')
    def health():
        return {'status': 'ok', 'data': 'fictional demo'}

    @app.get('/api/me')
    def me(identity: dict[str, str] = Depends(firebase_identity)):
        return JSONResponse(identity, headers={'Cache-Control': 'no-store'})

    app.include_router(router)
    app.include_router(roster_router)
    if (
        os.getenv('APP_ENV') == 'local'
        and os.getenv('ENABLE_LOCAL_PLAYER_WRITES') == '1'
        and engine.dialect.name == 'sqlite'
    ):
        app.include_router(local_player_router)
    return app


app = create_app()
