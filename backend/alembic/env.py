from alembic import context

from app import models
from app.database import database_url, make_engine


if context.is_offline_mode():
    context.configure(dialect_name='postgresql', target_metadata=models.Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = make_engine(database_url(require_postgresql=True))
    try:
        with engine.connect() as connection:
            context.configure(connection=connection, target_metadata=models.Base.metadata)
            with context.begin_transaction():
                context.run_migrations()
    finally:
        engine.dispose()
