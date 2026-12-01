"""Create the CS2 Arena schema."""

from alembic import op
import sqlalchemy as sa


revision = '0001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'teams',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('country', sa.String(), nullable=False),
        sa.Column('ranking', sa.Integer(), nullable=False),
        sa.Column('logo', sa.String(), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'tournaments',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('location', sa.String(), nullable=False),
        sa.Column('startDate', sa.String(), nullable=False),
        sa.Column('endDate', sa.String(), nullable=False),
        sa.Column('status', sa.String(), nullable=False),
        sa.Column('prizePool', sa.Integer(), nullable=False),
        sa.Column('image', sa.String(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'matches',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('team1Id', sa.String(), nullable=False),
        sa.Column('team2Id', sa.String(), nullable=False),
        sa.Column('tournamentId', sa.String(), nullable=False),
        sa.Column('startTime', sa.String(), nullable=False),
        sa.Column('status', sa.String(), nullable=False),
        sa.Column('score1', sa.Integer(), nullable=True),
        sa.Column('score2', sa.Integer(), nullable=True),
        sa.Column('featured', sa.Boolean(), nullable=False),
        sa.CheckConstraint("(status = 'upcoming' AND score1 IS NULL AND score2 IS NULL) OR (status = 'completed' AND score1 IS NOT NULL AND score2 IS NOT NULL AND score1 != score2)"),
        sa.CheckConstraint('"team1Id" != "team2Id"'),
        sa.ForeignKeyConstraint(['team1Id'], ['teams.id']),
        sa.ForeignKeyConstraint(['team2Id'], ['teams.id']),
        sa.ForeignKeyConstraint(['tournamentId'], ['tournaments.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_matches_tournamentId'), 'matches', ['tournamentId'], unique=False)
    op.create_table(
        'news',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('summary', sa.Text(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('category', sa.String(), nullable=False),
        sa.Column('image', sa.String(), nullable=False),
        sa.Column('publishedAt', sa.String(), nullable=False),
        sa.Column('relatedTeamId', sa.String(), nullable=True),
        sa.ForeignKeyConstraint(['relatedTeamId'], ['teams.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'players',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('nickname', sa.String(length=80), nullable=False),
        sa.Column('nickname_key', sa.String(), nullable=False),
        sa.Column('firstName', sa.String(length=80), nullable=False),
        sa.Column('lastName', sa.String(length=80), nullable=False),
        sa.Column('nationality', sa.String(length=80), nullable=False),
        sa.Column('age', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(), nullable=False),
        sa.Column('teamId', sa.String(), nullable=True),
        sa.Column('status', sa.String(), nullable=False),
        sa.Column('rating', sa.Float(), nullable=False),
        sa.Column('image', sa.String(), nullable=False),
        sa.CheckConstraint('(status = \'active\' AND "teamId" IS NOT NULL) OR (status = \'free-agent\' AND "teamId" IS NULL)'),
        sa.CheckConstraint('age BETWEEN 16 AND 45'),
        sa.CheckConstraint('rating BETWEEN 0 AND 3'),
        sa.ForeignKeyConstraint(['teamId'], ['teams.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('nickname_key'),
    )
    op.create_index(op.f('ix_players_teamId'), 'players', ['teamId'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_players_teamId'), table_name='players')
    op.drop_table('players')
    op.drop_table('news')
    op.drop_index(op.f('ix_matches_tournamentId'), table_name='matches')
    op.drop_table('matches')
    op.drop_table('tournaments')
    op.drop_table('teams')
