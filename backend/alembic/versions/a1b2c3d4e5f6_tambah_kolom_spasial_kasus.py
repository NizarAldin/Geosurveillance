"""tambah kolom spasial kasus untuk csv geojson shp

Revision ID: a1b2c3d4e5f6
Revises: 9a1b2c3d4e5f
Create Date: 2026-12-05 01:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '9a1b2c3d4e5f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('cases', sa.Column('id_kasus', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('kelurahan_desa', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('status_kasus', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('tgl_kirim', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('jenis_kiriman', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('pengirim', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('pemilik_faskes', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('desa', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('kecamatan', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('kab_kota', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('spesimen', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('jml', sa.Integer(), nullable=True))
    op.add_column('cases', sa.Column('lab_uji', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('hasil', sa.String(), nullable=True))
    op.add_column('cases', sa.Column('dibuat_oleh', sa.String(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    for col in (
        'dibuat_oleh', 'hasil', 'lab_uji', 'jml', 'spesimen', 'kab_kota',
        'kecamatan', 'desa', 'pemilik_faskes', 'pengirim', 'jenis_kiriman',
        'tgl_kirim', 'status_kasus', 'kelurahan_desa', 'id_kasus',
    ):
        op.drop_column('cases', col)
