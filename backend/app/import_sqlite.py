"""Import or verify the local SQLite snapshot against PostgreSQL."""

import argparse
import sqlite3
from contextlib import closing
from pathlib import Path

from sqlalchemy import Boolean, inspect, select
from sqlalchemy.exc import SQLAlchemyError

from . import models
from .database import DEFAULT_DATABASE, database_url, make_engine


def read_source(path, tables):
    uri = path.resolve().as_uri() + '?mode=ro'
    with closing(sqlite3.connect(uri, uri=True)) as source:
        source.row_factory = sqlite3.Row
        source.execute('PRAGMA query_only = ON')
        source.execute('BEGIN')
        if source.execute('PRAGMA foreign_key_check').fetchone() is not None:
            raise ValueError('SQLite source has foreign key violations.')

        records = {}
        for table in tables:
            rows = source.execute(f'SELECT * FROM "{table.name}"')
            if {column[0] for column in rows.description} != set(table.columns.keys()):
                raise ValueError(f'SQLite columns do not match the model for {table.name}.')
            booleans = [column.name for column in table.columns if isinstance(column.type, Boolean)]
            records[table.name] = []
            for row in rows:
                record = dict(row)
                for name in booleans:
                    if record[name] not in (0, 1):
                        raise ValueError(f'Invalid SQLite boolean in {table.name}.{name}.')
                    record[name] = bool(record[name])
                records[table.name].append(record)
        return records


def verify(connection, tables, records):
    inspector = inspect(connection)
    for table in tables:
        expected = {row['id']: row for row in records[table.name]}
        actual = {row['id']: dict(row) for row in connection.execute(select(table)).mappings()}
        if expected != actual:
            raise ValueError(f'ID or field mismatch in {table.name}.')

        expected_keys = {
            (key.parent.name, key.column.table.name, key.column.name)
            for key in table.foreign_keys
        }
        observed_keys = {
            (key['constrained_columns'][0], key['referred_table'], key['referred_columns'][0])
            for key in inspector.get_foreign_keys(table.name)
            if len(key['constrained_columns']) == len(key['referred_columns']) == 1
        }
        if expected_keys != observed_keys:
            raise ValueError(f'Foreign key definitions differ in {table.name}.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=DEFAULT_DATABASE)
    parser.add_argument('--verify-only', action='store_true', help='Compare without importing.')
    args = parser.parse_args()

    try:
        url = database_url(require_postgresql=True)
        catalog = {'teams', 'tournaments', 'matches', 'news', 'players'}
        tables = [table for table in models.Base.metadata.sorted_tables if table.name in catalog]
        records = read_source(args.source, tables)
        engine = make_engine(url)
        try:
            with engine.connect().execution_options(
                isolation_level='REPEATABLE READ' if args.verify_only else 'READ COMMITTED'
            ) as connection, connection.begin():
                if args.verify_only:
                    connection.exec_driver_sql('SET TRANSACTION READ ONLY')
                else:
                    # Lock the catalog tables before checking emptiness to exclude concurrent inserts.
                    names = ', '.join(connection.dialect.identifier_preparer.format_table(table) for table in tables)
                    connection.exec_driver_sql(f'LOCK TABLE {names} IN SHARE ROW EXCLUSIVE MODE')
                    for table in tables:
                        if connection.execute(select(table.c.id).limit(1)).first() is not None:
                            raise ValueError(f'Target table {table.name} already contains data. Import cancelled.')
                    for table in tables:
                        if records[table.name]:
                            connection.execute(table.insert(), records[table.name])
                verify(connection, tables, records)
        finally:
            engine.dispose()
    except ValueError as error:
        parser.exit(1, f'{error}\n')
    except (SQLAlchemyError, sqlite3.Error) as error:
        parser.exit(1, f'Database operation failed ({type(error).__name__}). Check the source, PostgreSQL connection and Alembic migration.\n')

    for table in tables:
        print(f'{table.name}: {len(records[table.name])} rows verified')
    print('Verification passed.' if args.verify_only else 'Import committed.')


if __name__ == '__main__':
    main()
