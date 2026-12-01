"""One-time import of backend/arena.db into an empty cloud PostgreSQL database (Render).

Usage (Windows PowerShell 5.1 or PowerShell 7, from any folder):
    $env:RENDER_DB_URL = Read-Host 'External Database URL'
    backend/.venv/Scripts/python.exe -I scripts/cloud_import.py
    Remove-Item Env:RENDER_DB_URL

The URL is taken from RENDER_DB_URL (or asked with a hidden prompt when it is not set) and is
passed only to the child processes through their environment. It is never printed or saved.
Steps stop at the first failure: Alembic revision check -> import -> row/field verification ->
row counts. The import refuses to run when the catalog tables already contain data.
"""
import getpass
import os
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / 'backend'
VENV_PYTHON = BACKEND / '.venv' / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
PYTHON = str(VENV_PYTHON if VENV_PYTHON.exists() else Path(sys.executable))
EXPECTED = {'players': 153, 'teams': 24, 'matches': 40, 'tournaments': 12, 'news': 30}

COUNT_CODE = f'''
import sys
from sqlalchemy import text
from app.database import database_url, make_engine
expected = {EXPECTED!r}
engine = make_engine(database_url(require_postgresql=True))
ok = True
with engine.connect() as connection:
    for table, count in expected.items():
        actual = connection.execute(text(f'SELECT count(*) FROM "{{table}}"')).scalar()
        ok &= actual == count
        print(f'{{table}}: {{actual}} (expected {{count}})', 'OK' if actual == count else 'MISMATCH')
engine.dispose()
sys.exit(0 if ok else 1)
'''


def read_url():
    url = os.environ.get('RENDER_DB_URL', '').strip()
    if url:
        print('Using the URL from the RENDER_DB_URL environment variable.')
    else:
        url = getpass.getpass('Paste the External Database URL and press Enter (input is hidden): ').strip()
    # Exactly one postgres URL: a double paste would contain the scheme twice.
    if (not url.startswith(('postgres://', 'postgresql://')) or url.count('://') != 1
            or any(character.isspace() for character in url)):
        sys.exit('This does not look like exactly one PostgreSQL URL. Nothing was run.')
    return url


def main():
    env = {**os.environ, 'DATABASE_URL': read_url(), 'PGSSLMODE': 'require'}
    env.pop('RENDER_DB_URL', None)

    def run(label, *args, capture=False):
        print(f'\n== {label}', flush=True)
        result = subprocess.run([PYTHON, *args], cwd=BACKEND, env=env, text=True, capture_output=capture)
        if capture:
            print(result.stdout.strip() or '(no output)')
            if result.stderr.strip():
                print(result.stderr.strip())
        if result.returncode:
            sys.exit(f'\n{label} failed (exit code {result.returncode}). Later steps were not run.')
        return result.stdout if capture else ''

    revision = run('Alembic revision of the cloud database', '-m', 'alembic', 'current', capture=True)
    if '(head)' not in revision:
        sys.exit('\nThe cloud database has no tables yet (no Alembic head). Start or redeploy the Render '
                 'service once so its startCommand runs the migrations, then run this again.')
    run('Import catalog from backend/arena.db', '-m', 'app.import_sqlite')
    run('Verify every row and field against arena.db', '-m', 'app.import_sqlite', '--verify-only')
    run('Row counts', '-c', COUNT_CODE)
    print('\nDone. Remove your IP from the database Access Control list.')


if __name__ == '__main__':
    main()
