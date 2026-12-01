import os

import firebase_admin
from firebase_admin import auth
from firebase_admin.exceptions import FirebaseError
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.exceptions import GoogleAuthError

bearer = HTTPBearer(auto_error=False)


def initialize_firebase(app):
    project_id = os.getenv('FIREBASE_PROJECT_ID')
    emulator = os.getenv('FIREBASE_AUTH_EMULATOR_HOST')
    if os.getenv('APP_ENV') == 'production' and (emulator or not project_id or project_id.startswith('demo-')):
        raise ValueError('Production requires a cloud Firebase project and no Auth Emulator.')
    if not project_id:
        return None
    if emulator and (not project_id.startswith('demo-') or emulator.split(':')[0] not in ('127.0.0.1', 'localhost')):
        raise ValueError('Firebase Auth Emulator requires a demo project and a loopback host.')
    return firebase_admin.initialize_app(options={'projectId': project_id}, name=f'cs2-arena-{id(app)}')


def unauthorized():
    return HTTPException(
        401, detail={'code': 'UNAUTHORIZED', 'message': 'Sign in to view your profile.'},
        headers={'WWW-Authenticate': 'Bearer'},
    )


def firebase_identity(
    request: Request, credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
):
    if not credentials:
        raise unauthorized()
    firebase_app = request.app.state.firebase_app
    if firebase_app is None:
        raise HTTPException(503, detail={'code': 'AUTH_UNAVAILABLE', 'message': 'Account service is unavailable.'})
    try:
        claims = auth.verify_id_token(credentials.credentials, app=firebase_app)
    except (auth.InvalidIdTokenError, auth.ExpiredIdTokenError):
        raise unauthorized() from None
    except (FirebaseError, GoogleAuthError, ValueError):
        raise HTTPException(503, detail={'code': 'AUTH_UNAVAILABLE', 'message': 'Account service is unavailable.'}) from None
    uid, email = claims.get('uid'), claims.get('email')
    if not isinstance(uid, str) or not uid or not isinstance(email, str) or not email:
        raise unauthorized()
    return {'uid': uid, 'email': email}
