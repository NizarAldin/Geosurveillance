from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import case, func
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_owned_project
from app.database import get_db
from app.models.case import Case
from app.models.project import Project, StatusProject
from app.models.user import User
from app.schemas.case import CaseCreate, CaseResponse, CaseTerkendaliUpdate
from app.schemas.project import (
    AmbangResponse,
    DashboardResponse,
    ProjectCreate,
    ProjectLokasi,
    ProjectResponse,
    ProjectRingkas,
    ResumeResponse,
)
from app.services.csv_import import tentukan_status
from app.services.pemodelan import terapkan_ambang
from app.services.ringkasan import AMBANG_KUNING, AMBANG_MERAH, cek_kesiapan, hitung_ringkasan_data

router = APIRouter()


@router.post("/project", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Profil Proyek: buat project baru dengan status draft."""
    project = Project(
        owner_id=current_user.id,
        nama=data.nama,
        deskripsi=data.deskripsi,
        status=StatusProject.draft.value,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project

def _samakan_jenis(db: Session, kategori, jenis: str | None) -> str | None:
    """Kalau jenis yang sama (beda huruf besar/kecil) sudah pernah dipakai, pakai penulisan yang pertama."""
    if not jenis:
        return None
    ada = (
        db.query(Project.jenis)
        .filter(Project.kategori == kategori, func.lower(Project.jenis) == jenis.lower())
        .order_by(Project.id)
        .first()
    )
    return ada[0] if ada else jenis


@router.put("/project/{project_id}/lokasi", response_model=ProjectResponse)
def set_lokasi(
    data: ProjectLokasi,
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Design Lokasi: simpan kategori, wilayah, titik pusat, dan radius."""
    project.kategori = data.kategori
    project.provinsi = data.provinsi
    project.kabupaten = data.kabupaten
    project.jenis = _samakan_jenis(db, data.kategori, data.jenis)
    project.latitude = data.latitude
    project.longitude = data.longitude
    project.radius_km = data.radius_km
    db.commit()
    db.refresh(project)
    return project


@router.get("/project/{project_id}", response_model=ProjectResponse)
def get_project(project: Project = Depends(get_owned_project)):
    """Ambil isi project milik sendiri (untuk melanjutkan draft atau halaman Resume)."""
    return project


@router.put("/project/{project_id}", response_model=ProjectResponse)
def update_project(
    data: ProjectCreate,
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Perbarui nama dan deskripsi proyek."""
    project.nama = data.nama
    project.deskripsi = data.deskripsi
    project.data_diperbarui_pada = datetime.now(timezone.utc)
    db.commit()
    db.refresh(project)
    return project


@router.get("/project/{project_id}/titik", response_model=list[CaseResponse])
def list_project_titik(
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Daftar titik kasus milik proyek (baik draft maupun terbit) untuk admin."""
    return db.query(Case).filter(Case.project_id == project.id).order_by(Case.id).all()


@router.post("/project/{project_id}/titik", response_model=CaseResponse, status_code=status.HTTP_201_CREATED)
def add_project_titik(
    data: CaseCreate,
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Tambah satu titik kasus secara manual ke dalam proyek."""
    if not project.provinsi:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Lengkapi Design Lokasi (provinsi & wilayah) terlebih dahulu.",
        )
    titik = Case(
        project_id=project.id,
        wilayah=data.wilayah,
        provinsi=project.provinsi,
        latitude=data.latitude,
        longitude=data.longitude,
        jumlah_kasus=data.jumlah_kasus,
        level_status=tentukan_status(data.jumlah_kasus),
    )
    db.add(titik)
    project.data_diperbarui_pada = datetime.now(timezone.utc)
    db.commit()
    db.refresh(titik)
    return titik


@router.delete("/project/{project_id}/titik/{case_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project_titik(
    case_id: int,
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Hapus satu titik kasus dari proyek."""
    titik = db.query(Case).filter(Case.id == case_id, Case.project_id == project.id).first()
    if titik is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Titik tidak ditemukan.")
    db.delete(titik)
    project.data_diperbarui_pada = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.patch("/project/{project_id}/titik/{case_id}/terkendali", response_model=CaseResponse)
def set_project_titik_terkendali(
    case_id: int,
    data: CaseTerkendaliUpdate,
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Tandai titik kasus (< 50 kasus) sebagai Terkendali atau tidak oleh pemilik proyek."""
    titik = db.query(Case).filter(Case.id == case_id, Case.project_id == project.id).first()
    if titik is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Titik tidak ditemukan.")
    if titik.jumlah_kasus >= 50:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Status Terkendali hanya dapat diatur untuk titik dengan jumlah kasus di bawah 50.",
        )
    titik.is_terkendali = data.is_terkendali
    project.data_diperbarui_pada = datetime.now(timezone.utc)
    db.commit()
    db.refresh(titik)
    return titik


@router.delete("/project/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Hapus project beserta seluruh titik kasusnya (semua akun adalah admin)."""
    db.query(Case).filter(Case.project_id == project.id).delete()
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Daftar seluruh project (semua akun adalah admin), lengkap dengan jumlah titik dan total kasus per project."""
    rows = (
        db.query(Project, User.username)
        .join(User, User.id == Project.owner_id)
        .order_by(Project.created_at.desc())
        .all()
    )
    project_ids = [p.id for p, _ in rows]
    angka = {}
    if project_ids:
        angka = {
            project_id: (int(titik), int(kasus), int(merah))
            for project_id, titik, kasus, merah in (
                db.query(
                    Case.project_id,
                    func.count(Case.id),
                    func.coalesce(func.sum(Case.jumlah_kasus), 0),
                    func.coalesce(func.sum(case((Case.level_status == "merah", 1), else_=0)), 0),
                )
                .filter(Case.project_id.in_(project_ids))
                .group_by(Case.project_id)
                .all()
            )
        }
    daftar = []
    for p, owner_username in rows:
        titik, kasus, merah = angka.get(p.id, (0, 0, 0))
        daftar.append(
            ProjectRingkas(
                **ProjectResponse.model_validate(p).model_dump(),
                owner_username=owner_username,
                jumlah_titik=titik,
                total_kasus=kasus,
                jumlah_merah=merah,
            )
        )
    return {
        "username": current_user.username,
        "total_project": len(daftar),
        "projects": daftar,
    }


@router.get("/project/{project_id}/resume", response_model=ResumeResponse)
def get_resume(
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Langkah 4 (Resume): rangkuman profil, lokasi, dan data sebelum diterbitkan."""
    ringkasan = hitung_ringkasan_data(db, project.id)
    belum_lengkap = cek_kesiapan(project, ringkasan["jumlah_titik"])
    return {
        "id": project.id,
        "nama": project.nama,
        "deskripsi": project.deskripsi,
        "status": project.status,
        "lokasi": {
            "kategori": project.kategori,
            "jenis": project.jenis,
            "provinsi": project.provinsi,
            "kabupaten": project.kabupaten,
            "latitude": project.latitude,
            "longitude": project.longitude,
            "radius_km": project.radius_km,
            "lengkap": not any("Lokasi" in a for a in belum_lengkap),
        },
        "file": {
            "nama_file": project.nama_file,
            "diperbarui_pada": project.data_diperbarui_pada,
            **ringkasan,
            "ambang_kuning": AMBANG_KUNING,
            "ambang_merah": AMBANG_MERAH,
        },
        "siap_terbit": not belum_lengkap,
        "belum_lengkap": belum_lengkap,
    }


@router.post("/project/{project_id}/unpublish", response_model=ProjectResponse)
def unpublish_project(
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Kembalikan project terbit menjadi draft."""
    project.status = StatusProject.draft.value
    project.data_diperbarui_pada = datetime.now(timezone.utc)
    db.commit()
    db.refresh(project)
    return project


@router.post("/project/{project_id}/publish", response_model=ProjectResponse)
def publish_project(
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Terbitkan project: draft -> terbit. Tanpa approval, langsung tampil ke publik."""
    if project.status == StatusProject.terbit.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Project sudah terbit.",
        )

    ringkasan = hitung_ringkasan_data(db, project.id)
    belum_lengkap = cek_kesiapan(project, ringkasan["jumlah_titik"])
    if belum_lengkap:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "pesan": "Project belum siap diterbitkan.",
                "belum_lengkap": belum_lengkap,
            },
        )

    project.status = StatusProject.terbit.value
    project.data_diperbarui_pada = datetime.now(timezone.utc)
    db.commit()
    db.refresh(project)
    return project


@router.put("/project/{project_id}/ambang", response_model=AmbangResponse)
def set_ambang(
    project: Project = Depends(get_owned_project),
    db: Session = Depends(get_db),
):
    """Hitung ulang status semua titik dari jumlah kasusnya."""
    return terapkan_ambang(db, project)