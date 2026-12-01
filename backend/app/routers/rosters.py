from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from ..firebase_auth import firebase_identity
from ..models import Player, Roster, RosterMember
from .api import get_db

router = APIRouter(prefix='/api/rosters', tags=['rosters'])
Database = Annotated[Session, Depends(get_db)]
Identity = Annotated[dict[str, str], Depends(firebase_identity)]
RosterName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
member_options = selectinload(Roster.members).joinedload(RosterMember.player)


class RosterCreate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: RosterName
    description: Description | None = None


class RosterUpdate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: RosterName | None = None
    description: Description | None = None

    @field_validator('name')
    @classmethod
    def name_cannot_be_null(cls, value):
        if value is None:
            raise ValueError('Name is required.')
        return value


class MemberCreate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    playerId: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=128)]


def error(status, code, message):
    return HTTPException(status, detail={'code': code, 'message': message})


def owned_roster(db, uid, roster_id, *, lock=False):
    query = select(Roster).where(Roster.id == roster_id, Roster.owner_uid == uid)
    if lock:
        query = query.with_for_update()
    else:
        query = query.options(member_options)
    roster = db.scalar(query)
    if roster is None:
        raise error(404, 'ROSTER_NOT_FOUND', 'This roster could not be found.')
    return roster


def payload(roster):
    return {
        'id': roster.id,
        'name': roster.name,
        'description': roster.description,
        'members': [
            {'id': member.player_id, 'nickname': member.player.nickname, 'role': member.player.role}
            for member in roster.members
        ],
    }


def private(data, status=200):
    return JSONResponse(data, status_code=status, headers={'Cache-Control': 'no-store'})


@router.get('')
def list_rosters(identity: Identity, db: Database):
    query = select(Roster).where(Roster.owner_uid == identity['uid']).options(member_options)
    query = query.order_by(Roster.name, Roster.id)
    return private([payload(roster) for roster in db.scalars(query)])


@router.post('', status_code=201)
def create_roster(data: RosterCreate, identity: Identity, db: Database):
    roster = Roster(id=str(uuid4()), owner_uid=identity['uid'], **data.model_dump())
    db.add(roster)
    result = payload(roster)
    db.commit()
    return private(result, 201)


@router.get('/{roster_id}')
def get_roster(roster_id: str, identity: Identity, db: Database):
    return private(payload(owned_roster(db, identity['uid'], roster_id)))


@router.patch('/{roster_id}')
def edit_roster(roster_id: str, data: RosterUpdate, identity: Identity, db: Database):
    roster = owned_roster(db, identity['uid'], roster_id, lock=True)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(roster, key, value)
    result = payload(roster)
    db.commit()
    return private(result)


@router.delete('/{roster_id}')
def delete_roster(roster_id: str, identity: Identity, db: Database):
    roster = owned_roster(db, identity['uid'], roster_id, lock=True)
    db.delete(roster)
    db.commit()
    return private({'success': True})


@router.post('/{roster_id}/members', status_code=201)
def add_member(roster_id: str, data: MemberCreate, identity: Identity, db: Database):
    roster = owned_roster(db, identity['uid'], roster_id, lock=True)
    # The roster row lock serializes member changes on PostgreSQL. The primary
    # key and unique, bounded slots also enforce the invariants in the database.
    members = roster.members
    if any(member.player_id == data.playerId for member in members):
        raise error(409, 'DUPLICATE_MEMBER', 'This player is already on the roster.')
    used_slots = {member.slot for member in members}
    slot = next((number for number in range(1, 6) if number not in used_slots), None)
    if slot is None:
        raise error(409, 'ROSTER_FULL', 'This roster already has five players.')
    player = db.get(Player, data.playerId)
    if player is None:
        raise error(404, 'PLAYER_NOT_FOUND', 'This player could not be found.')
    members.append(RosterMember(player=player, slot=slot))
    members.sort(key=lambda member: member.slot)
    result = payload(roster)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise error(409, 'ROSTER_CHANGED', 'The roster changed. Refresh it and try again.') from None
    return private(result, 201)


@router.delete('/{roster_id}/members/{player_id}')
def remove_member(roster_id: str, player_id: str, identity: Identity, db: Database):
    roster = owned_roster(db, identity['uid'], roster_id, lock=True)
    member = db.get(RosterMember, (roster.id, player_id))
    if member is None:
        raise error(404, 'MEMBER_NOT_FOUND', 'This player is not on the roster.')
    roster.members.remove(member)
    result = payload(roster)
    db.commit()
    return private(result)
