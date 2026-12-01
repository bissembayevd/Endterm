from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas
from ..media import present

router = APIRouter(prefix='/api')


def get_db(request: Request):
    with request.app.state.session_factory() as session:
        yield session


def find(session, model, record_id):
    record = session.get(model, record_id)
    if record is None:
        raise HTTPException(404, detail={'code': 'NOT_FOUND', 'message': 'The requested record was not found.'})
    return record


def directory_page(db, query, conditions, order, page, page_size, schema):
    """Counts matches, clamps the page and returns one sorted page (same contract as /players/directory)."""
    total = db.scalar(select(func.count()).select_from(query.where(*conditions).subquery()))
    page = min(page, max(1, (total + page_size - 1) // page_size))
    records = db.scalars(query.where(*conditions).order_by(*order).offset((page - 1) * page_size).limit(page_size))
    return {'items': [present(record, schema) for record in records], 'total': total, 'page': page, 'pageSize': page_size}


PageNumber = Annotated[int, Query(ge=1)]
PageSize = Annotated[int, Query(ge=1, le=50)]


@router.get('/players', response_model=list[schemas.PlayerOut])
def players(db: Session = Depends(get_db)):
    return [present(record, schemas.PlayerOut) for record in db.scalars(select(models.Player).order_by(models.Player.id)).all()]


@router.get('/players/directory/options', response_model=schemas.PlayerDirectoryOptions)
def player_directory_options(
    db: Session = Depends(get_db),
    status: Literal['', 'active', 'free-agent'] = '',
):
    # With status, only countries and roles that have players with that status are listed
    # (the Free agents page must not offer a country that would always return 0 results).
    player = models.Player
    conditions = [player.status == status] if status else []
    countries = db.scalars(select(player.nationality).where(*conditions).distinct().order_by(player.nationality)).all()
    roles = db.scalars(select(player.role).where(*conditions).distinct().order_by(player.role)).all()
    teams = db.execute(select(models.Team.id, models.Team.name).order_by(models.Team.name)).mappings().all()
    return {'countries': countries, 'roles': roles, 'teams': teams}


@router.get('/players/directory', response_model=schemas.PlayerDirectoryPage)
def player_directory(
    db: Session = Depends(get_db),
    q: Annotated[str, Query(max_length=160)] = '',
    country: Annotated[str, Query(max_length=80)] = '',
    team: Annotated[str, Query(max_length=128)] = '',
    role: Annotated[str, Query(max_length=80)] = '',
    status: Literal['', 'active', 'free-agent'] = '',
    age: Literal['', 'under-19', '19-24', '25-plus'] = '',
    sort: Literal['rating-desc', 'rating-asc', 'nickname-asc', 'nickname-desc', 'age-asc', 'age-desc'] = 'rating-desc',
    page: Annotated[int, Query(ge=1)] = 1,
    pageSize: Annotated[int, Query(ge=1, le=50)] = 10,
):
    player = models.Player
    search = q.strip().casefold()
    conditions = [
        column == value for column, value in [
            (player.nationality, country), (player.teamId, team),
            (player.role, role), (player.status, status),
        ] if value
    ]
    if search:
        full_name = func.lower(player.firstName + ' ' + player.lastName)
        conditions.append(or_(
            player.nickname_key.contains(search, autoescape=True),
            full_name.contains(search, autoescape=True),
        ))
    age_ranges = {
        'under-19': player.age < 19,
        '19-24': player.age.between(19, 24),
        '25-plus': player.age >= 25,
    }
    if age:
        conditions.append(age_ranges[age])

    columns = {'rating': player.rating, 'nickname': player.nickname_key, 'age': player.age}
    field, direction = sort.rsplit('-', 1)
    order = columns[field].asc() if direction == 'asc' else columns[field].desc()
    total = db.scalar(select(func.count()).select_from(player).where(*conditions))
    page = min(page, max(1, (total + pageSize - 1) // pageSize))
    query = select(player).where(*conditions).order_by(order, player.id).offset((page - 1) * pageSize).limit(pageSize)
    return {
        'items': [present(record, schemas.PlayerOut) for record in db.scalars(query)],
        'total': total,
        'page': page,
        'pageSize': pageSize,
    }


@router.get('/players/{record_id}', response_model=schemas.PlayerOut)
def player(record_id: str, db: Session = Depends(get_db)):
    return present(find(db, models.Player, record_id), schemas.PlayerOut)


@router.get('/teams', response_model=list[schemas.TeamOut])
def teams(db: Session = Depends(get_db)):
    return [present(record, schemas.TeamOut) for record in db.scalars(select(models.Team).options(selectinload(models.Team.players)).order_by(models.Team.id)).all()]


@router.get('/teams/directory/options', response_model=schemas.TeamDirectoryOptions)
def team_directory_options(db: Session = Depends(get_db)):
    countries = db.scalars(select(models.Team.country).distinct().order_by(models.Team.country)).all()
    return {'countries': countries}


@router.get('/teams/directory', response_model=schemas.TeamDirectoryPage)
def team_directory(
    db: Session = Depends(get_db),
    q: Annotated[str, Query(max_length=80)] = '',
    country: Annotated[str, Query(max_length=80)] = '',
    sort: Literal['ranking', 'name-asc', 'name-desc'] = 'ranking',
    page: PageNumber = 1,
    pageSize: PageSize = 10,
):
    team = models.Team
    conditions = [team.country == country] if country else []
    if q.strip():
        conditions.append(func.lower(team.name).contains(q.strip().casefold(), autoescape=True))
    order = {
        'ranking': [team.ranking.asc()],
        'name-asc': [func.lower(team.name).asc()],
        'name-desc': [func.lower(team.name).desc()],
    }[sort] + [team.id]
    query = select(team).options(selectinload(team.players))
    return directory_page(db, query, conditions, order, page, pageSize, schemas.TeamOut)


@router.get('/teams/{record_id}', response_model=schemas.TeamOut)
def team(record_id: str, db: Session = Depends(get_db)):
    return present(find(db, models.Team, record_id), schemas.TeamOut)


@router.get('/news', response_model=list[schemas.NewsOut])
def news(db: Session = Depends(get_db)):
    return [present(record, schemas.NewsOut) for record in db.scalars(select(models.News).order_by(models.News.id)).all()]


@router.get('/news/{record_id}', response_model=schemas.NewsOut)
def article(record_id: str, db: Session = Depends(get_db)):
    return present(find(db, models.News, record_id), schemas.NewsOut)


@router.get('/matches', response_model=list[schemas.MatchOut])
def matches(db: Session = Depends(get_db)):
    return [present(record, schemas.MatchOut) for record in db.scalars(select(models.Match).order_by(models.Match.id)).all()]


@router.get('/matches/directory', response_model=schemas.MatchDirectoryPage)
def match_directory(
    db: Session = Depends(get_db),
    status: Literal['', 'upcoming', 'completed'] = '',
    tournament: Annotated[str, Query(max_length=128)] = '',
    team: Annotated[str, Query(max_length=128)] = '',
    sort: Literal['date-asc', 'date-desc'] = 'date-asc',
    page: PageNumber = 1,
    pageSize: PageSize = 10,
):
    match = models.Match
    conditions = [column == value for column, value in [(match.status, status), (match.tournamentId, tournament)] if value]
    if team:
        conditions.append(or_(match.team1Id == team, match.team2Id == team))
    # startTime is an ISO-8601 string in one format, so text order is chronological order.
    order = [match.startTime.asc() if sort == 'date-asc' else match.startTime.desc(), match.id]
    return directory_page(db, select(match), conditions, order, page, pageSize, schemas.MatchOut)


@router.get('/matches/{record_id}', response_model=schemas.MatchOut)
def match(record_id: str, db: Session = Depends(get_db)):
    return present(find(db, models.Match, record_id), schemas.MatchOut)


@router.get('/tournaments', response_model=list[schemas.TournamentOut])
def tournaments(db: Session = Depends(get_db)):
    return [present(record, schemas.TournamentOut) for record in db.scalars(select(models.Tournament).order_by(models.Tournament.id)).all()]


@router.get('/tournaments/directory', response_model=schemas.TournamentDirectoryPage)
def tournament_directory(
    db: Session = Depends(get_db),
    status: Literal['', 'upcoming', 'ongoing', 'completed'] = '',
    sort: Literal['date-asc', 'date-desc', 'prize-desc'] = 'date-asc',
    page: PageNumber = 1,
    pageSize: PageSize = 6,
):
    item = models.Tournament
    conditions = [item.status == status] if status else []
    order = {
        'date-asc': [item.startDate.asc()],
        'date-desc': [item.startDate.desc()],
        'prize-desc': [item.prizePool.desc()],
    }[sort] + [item.id]
    return directory_page(db, select(item), conditions, order, page, pageSize, schemas.TournamentOut)


@router.get('/tournaments/{record_id}', response_model=schemas.TournamentOut)
def tournament(record_id: str, db: Session = Depends(get_db)):
    return present(find(db, models.Tournament, record_id), schemas.TournamentOut)
