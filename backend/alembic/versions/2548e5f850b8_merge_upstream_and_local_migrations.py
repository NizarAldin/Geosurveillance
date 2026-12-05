""" merge_upstream_and_local_migrations

Revision ID: 2548e5f850b8
Revises: 298d6c94356a, a1b2c3d4e5f6
Create Date: 2026-12-05 08:45:55.794951

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '2548e5f850b8'
down_revision: Union[str, Sequence[str], None] = ('298d6c94356a', 'a1b2c3d4e5f6')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
