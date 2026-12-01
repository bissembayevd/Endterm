import os
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import create_app


def create_local_write_app(url):
    with patch.dict(os.environ, {'APP_ENV': 'local', 'ENABLE_LOCAL_PLAYER_WRITES': '1'}):
        return create_app(url)


def local_client(app):
    return TestClient(app, client=('127.0.0.1', 50000))
