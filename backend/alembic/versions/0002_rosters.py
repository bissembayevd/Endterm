"""Add user-owned rosters and five numbered member slots."""

from alembic import op
import sqlalchemy as sa

revision = '0002_rosters'
down_revision = '0001_initial'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'rosters',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('owner_uid', sa.String(128), nullable=False),
        sa.Column('name', sa.String(80), nullable=False),
        sa.Column('description', sa.String(500), nullable=True),
    )
    op.create_index('ix_rosters_owner_uid', 'rosters', ['owner_uid'])
    op.create_table(
        'roster_members',
        sa.Column('roster_id', sa.String(), sa.ForeignKey('rosters.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('player_id', sa.String(), sa.ForeignKey('players.id'), primary_key=True),
        sa.Column('slot', sa.Integer(), nullable=False),
        sa.CheckConstraint('slot BETWEEN 1 AND 5', name='ck_roster_members_slot'),
        sa.UniqueConstraint('roster_id', 'slot', name='uq_roster_members_slot'),
    )
    op.create_index('ix_roster_members_player_id', 'roster_members', ['player_id'])


def downgrade():
    op.drop_table('roster_members')
    op.drop_table('rosters')
