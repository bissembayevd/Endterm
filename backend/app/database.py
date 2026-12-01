import os
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, sessionmaker


class Base(DeclarativeBase):
    pass


DEFAULT_DATABASE = Path(__file__).resolve().parents[1] / 'arena.db'


def database_url(url=None, *, require_postgresql=False):
    configured = url or os.getenv('DATABASE_URL')
    if not configured:
        if require_postgresql:
            raise ValueError('Set DATABASE_URL to a PostgreSQL database.')
        configured = f'sqlite:///{DEFAULT_DATABASE.as_posix()}'
    parsed = make_url(configured)
    if parsed.drivername in ('postgres', 'postgresql'):
        parsed = parsed.set(drivername='postgresql+psycopg')
    if require_postgresql and parsed.get_backend_name() != 'postgresql':
        raise ValueError('DATABASE_URL must point to PostgreSQL.')
    return parsed


def make_engine(url=None):
    url = database_url(url)
    if url.get_backend_name() != 'sqlite':
        return create_engine(url, pool_pre_ping=True, hide_parameters=True)

    # Allow short concurrent writes to finish before reporting a busy database.
    engine = create_engine(url, connect_args={'check_same_thread': False, 'timeout': 15})

    @event.listens_for(engine, 'connect')
    def enable_foreign_keys(connection, _):
        connection.execute('PRAGMA foreign_keys=ON')

    return engine


def session_factory(engine):
    return sessionmaker(bind=engine, expire_on_commit=False)
