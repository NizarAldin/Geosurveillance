from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.deps import get_owned_project
from app.database import get_db
from app.models.case import Case
from app.models.project import KategoriProject, Project, StatusProject
from app.schemas.case import CaseResponse, UploadResponse
from app.services.csv_import import (
    AMBANG_KUNING,
    AMBANG_MERAH,
    CsvTidakValid,
    baca_file_spasial,
    tentukan_status,
)

router = APIRouter()

MAKS_UKURAN_BYTE = 50 * 1024 * 1024  # 50 MB
EKSTENSI_DITERIMA = (".csv", ".geojson", ".json", ".shp", ".zip")


@router.post("/{project_id}/upload", response_model=UploadResponse)
def upload_dataset(
    file: UploadFile = File(...),
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Langkah 3 (Design Data): upload CSV/GeoJSON/SHP berisi titik kasus & definisi lokasi otomatis."""
    nama_file = file.filename or ""
    if not nama_file.lower().endswith(EKSTENSI_DITERIMA):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Format file harus .csv, .geojson, atau .shp (.zip).",
        )

    isi = file.file.read(MAKS_UKURAN_BYTE + 1)
    if len(isi) > MAKS_UKURAN_BYTE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Ukuran file maksimal 50 MB.",
        )

    try:
        baris_data = baca_file_spasial(nama_file, isi)
    except CsvTidakValid as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "pesan": e.pesan,
                "kesalahan": e.kesalahan,
                "total_kesalahan": e.total_kesalahan,
            },
        )

    # Automatic location definer from uploaded dataset
    avg_lat = sum(b["latitude"] for b in baris_data) / len(baris_data)
    avg_lng = sum(b["longitude"] for b in baris_data) / len(baris_data)
    first_kab = next((b["kab_kota"] for b in baris_data if b.get("kab_kota")), None)
    first_prov = next((b["provinsi"] for b in baris_data if b.get("provinsi")), None)

    if project.kategori is None:
        project.kategori = KategoriProject.penyakit
    if not project.provinsi:
        project.provinsi = first_prov or "Indonesia"
    if not project.kabupaten and first_kab:
        project.kabupaten = first_kab
    if project.latitude is None or project.longitude is None:
        project.latitude = round(avg_lat, 5)
        project.longitude = round(avg_lng, 5)
    if project.radius_km is None:
        project.radius_km = 15.0

    prov_default = project.provinsi or "Indonesia"

    # Semua baris sudah valid. Ganti data lama dalam satu transaksi.
    db.query(Case).filter(Case.project_id == project.id).delete()
    db.add_all(
        [
            Case(
                project_id=project.id,
                wilayah=b["wilayah"],
                provinsi=b.get("provinsi") or prov_default,
                latitude=b["latitude"],
                longitude=b["longitude"],
                jumlah_kasus=b["jumlah_kasus"],
                tanggal=b.get("tanggal"),
                level_status=tentukan_status(b["jumlah_kasus"]),
                id_kasus=b.get("id_kasus"),
                kelurahan_desa=b.get("kelurahan_desa"),
                status_kasus=b.get("status_kasus"),
                tgl_kirim=b.get("tgl_kirim"),
                jenis_kiriman=b.get("jenis_kiriman"),
                pengirim=b.get("pengirim"),
                pemilik_faskes=b.get("pemilik_faskes"),
                desa=b.get("desa"),
                kecamatan=b.get("kecamatan"),
                kab_kota=b.get("kab_kota"),
                spesimen=b.get("spesimen"),
                jml=b.get("jml"),
                lab_uji=b.get("lab_uji"),
                hasil=b.get("hasil"),
                dibuat_oleh=b.get("dibuat_oleh"),
            )
            for b in baris_data
        ]
    )
    project.nama_file = nama_file
    project.data_diperbarui_pada = datetime.now(timezone.utc)
    db.commit()

    daftar_status = [tentukan_status(b["jumlah_kasus"]) for b in baris_data]
    return UploadResponse(
        project_id=project.id,
        nama_file=nama_file,
        jumlah_titik=len(baris_data),
        total_kasus=sum(b["jumlah_kasus"] for b in baris_data),
        jumlah_merah=daftar_status.count("merah"),
        jumlah_kuning=daftar_status.count("kuning"),
        jumlah_hijau=daftar_status.count("hijau"),
        ambang_kuning=AMBANG_KUNING,
        ambang_merah=AMBANG_MERAH,
    )


@router.get("/{project_id}/data", response_model=List[CaseResponse])
def get_project_data(project_id: int, db: Session = Depends(get_db)):
    """Data titik untuk peta publik. Hanya untuk project yang sudah terbit."""
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.status == StatusProject.terbit.value)
        .first()
    )
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project tidak ditemukan atau belum terbit.",
        )
    return db.query(Case).filter(Case.project_id == project_id).order_by(Case.id).all()
