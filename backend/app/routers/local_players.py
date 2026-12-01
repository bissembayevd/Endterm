from ipaddress import ip_address
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models, schemas
from ..media import present
from .api import find, get_db


def require_loopback(request: Request):
    try:
        is_local = request.client is not None and ip_address(request.client.host).is_loopback
    except ValueError:
        is_local = False
    if not is_local:
        raise HTTPException(403, detail='Local catalogue writes require a loopback connection.')


local_player_router = APIRouter(
    prefix='/api', dependencies=[Depends(require_loopback)], include_in_schema=False,
)


@local_player_router.post('/players', response_model=schemas.PlayerOut, status_code=201)
def add_player(data: schemas.PlayerCreate, db: Session = Depends(get_db)):
    key = data.nickname.casefold()
    if db.scalar(select(models.Player.id).where(models.Player.nickname_key == key)):
        raise HTTPException(409, detail={'code': 'DUPLICATE_PLAYER', 'message': 'That nickname is already registered.'})
    record = models.Player(id=f'player-added-{uuid4()}', nickname_key=key, **data.model_dump())
    db.add(record)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        # The unique database constraint also handles simultaneous submissions.
        raise HTTPException(409, detail={'code': 'DUPLICATE_PLAYER', 'message': 'That nickname is already registered.'})
    return present(record, schemas.PlayerOut)


@local_player_router.patch('/players/{record_id}', response_model=schemas.PlayerOut)
def update_player(record_id: str, data: schemas.PlayerUpdate, db: Session = Depends(get_db)):
    record = find(db, models.Player, record_id)
    changes = data.model_dump(exclude_unset=True)
    if 'nickname' in changes:
        key = changes['nickname'].casefold()
        duplicate = db.scalar(select(models.Player.id).where(
            models.Player.nickname_key == key, models.Player.id != record_id))
        if duplicate:
            raise HTTPException(409, detail={'code': 'DUPLICATE_PLAYER', 'message': 'That nickname is already registered.'})
        record.nickname_key = key
    for field, value in changes.items():
        setattr(record, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, detail={'code': 'DUPLICATE_PLAYER', 'message': 'That nickname is already registered.'})
    return present(record, schemas.PlayerOut)


