"""Isi database dengan akun siap pakai dan data contoh.

Jalankan dari folder backend (setelah `python -m alembic upgrade head`):

    python scripts/seed.py                  # akun + data contoh
    python scripts/seed.py --tanpa-demo     # hanya akun
    python scripts/seed.py --reset-password # kembalikan password akun ke bawaan

Aman dijalankan berulang: akun dan project contoh yang sudah ada tidak dibuat dua kali.

Akun bawaan
    username : SuperNoodle
    password : Fireplace1

Koordinat pada data contoh adalah perkiraan, hanya untuk memperlihatkan tampilan.
Ganti password bawaan lewat halaman Akun sebelum aplikasi dipakai di luar komputer sendiri.
"""

import argparse
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Supaya `python scripts/seed.py` bisa mengimpor paket `app` dari folder backend.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import func  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models.case import Case  # noqa: E402
from app.models.project import KategoriProject, Project, StatusProject  # noqa: E402
from app.models.user import User  # noqa: E402
from app.services.csv_import import tentukan_status  # noqa: E402
from app.services.pemodelan import JARAK_BAWAAN_KM, jalankan_pemodelan  # noqa: E402

USERNAME = "SuperNoodle"
PASSWORD = "Fireplace1"
EMAIL = "supernoodle@geosurveillance.id"
BIO = "Owner project GeoSurveillance"

ADMIN_ACCOUNTS = [
    (USERNAME, EMAIL, PASSWORD, BIO),
    ("AdminGeo", "admin@geosurveillance.id", "Admin1234", "Administrator Surveilans Nasional"),
]

# (wilayah, latitude, longitude, jumlah_kasus). Ambang merah = 10 (lihat csv_import.AMBANG_MERAH_DEFAULT).
DBD_LAMPUNG = [
    ("Gunung Sugih", -4.8350, 105.2700, 52),
    ("Terbanggi Besar", -4.8700, 105.2100, 31),
    ("Seputih Banyak", -4.9300, 105.4200, 14),
    ("Punggur", -4.9000, 105.1500, 6),
    ("Kota Gajah", -4.8000, 105.1000, 9),
    ("Bangun Rejo", -4.8900, 105.3300, 4),
    ("Seputih Raman", -4.9600, 105.3700, 2),
    ("Trimurjo", -5.0000, 105.2300, 11),
]
BANJIR_CITARUM = [
    ("Dayeuhkolot", -6.9840, 107.6270, 18),
    ("Baleendah", -7.0050, 107.6250, 24),
    ("Bojongsoang", -6.9800, 107.6650, 7),
    ("Rancaekek", -6.9600, 107.7600, 5),
    ("Majalaya", -7.0500, 107.7500, 12),
    ("Ciparay", -7.0400, 107.7100, 3),
    ("Cicalengka", -6.9850, 107.8300, 1),
]
MALARIA_JAYAPURA = [
    ("Sentani", -2.5700, 140.5200, 21),
    ("Waibu", -2.6000, 140.4800, 13),
    ("Ebungfauw", -2.6200, 140.4300, 8),
    ("Depapre", -2.5200, 140.0000, 3),
    ("Nimboran", -2.6500, 140.1800, 2),
]
ISPA_JAKARTA = [
    ("Cakung", -6.1830, 106.9420, 38),
    ("Duren Sawit", -6.2280, 106.9170, 26),
    ("Jatinegara", -6.2240, 106.8750, 15),
    ("Matraman", -6.2010, 106.8610, 8),
    ("Pasar Rebo", -6.3270, 106.8590, 4),
    ("Cipayung", -6.3280, 106.9060, 11),
]
CAMPAK_SURABAYA = [
    ("Wonokromo", -7.2990, 112.7350, 19),
    ("Gubeng", -7.2740, 112.7530, 12),
    ("Sukolilo", -7.2920, 112.7960, 6),
    ("Rungkut", -7.3220, 112.7850, 3),
    ("Tambaksari", -7.2540, 112.7560, 9),
]
LONGSOR_BOGOR = [
    ("Cisarua", -6.6740, 106.9350, 16),
    ("Megamendung", -6.6470, 106.8990, 11),
    ("Sukamakmur", -6.5880, 107.0180, 8),
    ("Pamijahan", -6.6570, 106.6480, 4),
    ("Cijeruk", -6.7040, 106.8010, 2),
]
GEMPA_PALU = [
    ("Palu Barat", -0.8920, 119.8560, 29),
    ("Palu Selatan", -0.9220, 119.8820, 17),
    ("Mantikulore", -0.8840, 119.8980, 10),
    ("Ulujadi", -0.8700, 119.8350, 5),
    ("Tawaeli", -0.7350, 119.8650, 3),
]
KARHUTLA_RIAU = [
    ("Pangkalan Kerinci", 0.3980, 101.8550, 15),
    ("Langgam", 0.2520, 101.7240, 12),
    ("Kuala Kampar", 0.4910, 103.0520, 7),
    ("Ukui", -0.1180, 102.0710, 4),
    ("Bunut", 0.3650, 102.2120, 2),
]

# nama, deskripsi, kategori, jenis, provinsi, kabupaten, pusat, radius_km, status, titik, nama_file, hari_lalu_dibuat, jam_lalu_data
DEMO_PROJECTS = [
    dict(
        nama="Surveilans DBD Lampung Tengah",
        deskripsi="Pemetaan sebaran kasus demam berdarah dengue per kecamatan di Kabupaten Lampung Tengah.",
        kategori=KategoriProject.penyakit, jenis="DBD",
        provinsi="Lampung", kabupaten="Lampung Tengah",
        pusat=(-4.8700, 105.2500), radius_km=5.0,
        status=StatusProject.terbit, titik=DBD_LAMPUNG, nama_file="dbd_lampung_tengah.csv",
        hari_dibuat=9, jam_data=5,
    ),
    dict(
        nama="Zona Kerawanan Banjir DAS Citarum",
        deskripsi="Kejadian banjir di bantaran Citarum, Kabupaten Bandung, dari laporan harian BPBD.",
        kategori=KategoriProject.bencana, jenis="Banjir",
        provinsi="Jawa Barat", kabupaten="Bandung",
        pusat=(-7.0000, 107.6500), radius_km=10.0,
        status=StatusProject.terbit, titik=BANJIR_CITARUM, nama_file="banjir_citarum.csv",
        hari_dibuat=4, jam_data=2,
    ),
    dict(
        nama="Input Data Malaria",
        deskripsi="Kasus malaria terkonfirmasi di wilayah Sentani dan sekitarnya.",
        kategori=KategoriProject.penyakit, jenis="Malaria",
        provinsi="Papua", kabupaten="Jayapura",
        pusat=(-2.5800, 140.4800), radius_km=8.0,
        status=StatusProject.terbit, titik=MALARIA_JAYAPURA, nama_file="malaria_jayapura.csv",
        hari_dibuat=21, jam_data=30,
    ),
    dict(
        nama="Klaster ISPA Jakarta Timur",
        deskripsi="Pemantauan insiden infeksi saluran pernapasan akut di wilayah Jakarta Timur.",
        kategori=KategoriProject.penyakit, jenis="ISPA",
        provinsi="DKI Jakarta", kabupaten="Jakarta Timur",
        pusat=(-6.2250, 106.9000), radius_km=6.0,
        status=StatusProject.terbit, titik=ISPA_JAKARTA, nama_file="ispa_jakarta_timur.csv",
        hari_dibuat=6, jam_data=3,
    ),
    dict(
        nama="Surveilans Campak Surabaya",
        deskripsi="Deteksi dini klaster campak di kecamatan padat penduduk Kota Surabaya.",
        kategori=KategoriProject.penyakit, jenis="Campak",
        provinsi="Jawa Timur", kabupaten="Surabaya",
        pusat=(-7.2850, 112.7550), radius_km=5.0,
        status=StatusProject.terbit, titik=CAMPAK_SURABAYA, nama_file="campak_surabaya.csv",
        hari_dibuat=11, jam_data=8,
    ),
    dict(
        nama="Potensi Tanah Longsor Puncak Bogor",
        deskripsi="Titik kejadian longsor dan pergerakan tanah di kawasan lereng selatan Kabupaten Bogor.",
        kategori=KategoriProject.bencana, jenis="Tanah Longsor",
        provinsi="Jawa Barat", kabupaten="Bogor",
        pusat=(-6.6600, 106.8700), radius_km=12.0,
        status=StatusProject.terbit, titik=LONGSOR_BOGOR, nama_file="longsor_bogor.csv",
        hari_dibuat=5, jam_data=4,
    ),
    dict(
        nama="Monitoring Gempa & Likuefaksi Palu",
        deskripsi="Sebaran dampak getaran gempa bumi dan zona rawan patahan Palu-Koro.",
        kategori=KategoriProject.bencana, jenis="Gempa Bumi",
        provinsi="Sulawesi Tengah", kabupaten="Palu",
        pusat=(-0.8950, 119.8700), radius_km=8.0,
        status=StatusProject.terbit, titik=GEMPA_PALU, nama_file="gempa_palu.csv",
        hari_dibuat=7, jam_data=6,
    ),
    dict(
        nama="Karhutla Lahan Gambut Pelalawan",
        deskripsi="Pemantauan titik panas dan kebakaran hutan lahan gambut Kabupaten Pelalawan.",
        kategori=KategoriProject.bencana, jenis="Kebakaran Hutan",
        provinsi="Riau", kabupaten="Pelalawan",
        pusat=(0.3500, 102.0500), radius_km=15.0,
        status=StatusProject.terbit, titik=KARHUTLA_RIAU, nama_file="karhutla_riau.csv",
        hari_dibuat=8, jam_data=10,
    ),
    dict(
        nama="Covid (draft)",
        deskripsi="Draft: lokasi sudah dipilih, data belum diunggah.",
        kategori=KategoriProject.penyakit, jenis="Covid-19",
        provinsi="DI Yogyakarta", kabupaten="Sleman",
        pusat=(-7.7150, 110.3550), radius_km=5.0,
        status=StatusProject.draft, titik=[], nama_file=None,
        hari_dibuat=2, jam_data=None,
    ),
]


def pastikan_akun(db, reset_password: bool) -> User:
    utama: User | None = None
    for uname, mail, pwd, bio_text in ADMIN_ACCOUNTS:
        user = (
            db.query(User)
            .filter(func.lower(User.username) == uname.lower())
            .order_by(User.id)
            .first()
        )
        if user is None:
            user = db.query(User).filter(func.lower(User.email) == mail.lower()).first()

        if user is None:
            user = User(username=uname, email=mail, hashed_password=hash_password(pwd), bio=bio_text)
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"Akun dibuat: {uname} (id {user.id})")
        elif reset_password:
            user.hashed_password = hash_password(pwd)
            db.commit()
            print(f"Password akun {user.username} dikembalikan ke bawaan.")
        else:
            print(f"Akun {user.username} sudah ada, tidak diubah.")
        if utama is None:
            utama = user
    assert utama is not None
    return utama


def buat_data_contoh(db, pemilik: User) -> None:
    sekarang = datetime.now(timezone.utc)
    for data in DEMO_PROJECTS:
        ada = db.query(Project).filter(Project.owner_id == pemilik.id, Project.nama == data["nama"]).first()
        if ada:
            print(f"Project '{data['nama']}' sudah ada, dilewati.")
            continue

        lat, lon = data["pusat"]
        project = Project(
            owner_id=pemilik.id,
            nama=data["nama"],
            deskripsi=data["deskripsi"],
            kategori=data["kategori"],
            jenis=data["jenis"],
            provinsi=data["provinsi"],
            kabupaten=data["kabupaten"],
            latitude=lat,
            longitude=lon,
            radius_km=data["radius_km"],
            status=data["status"].value,
            nama_file=data["nama_file"],
            created_at=sekarang - timedelta(days=data["hari_dibuat"]),
            data_diperbarui_pada=(
                sekarang - timedelta(hours=data["jam_data"]) if data["jam_data"] is not None else None
            ),
        )
        db.add(project)
        db.flush()

        db.add_all(
            Case(
                project_id=project.id,
                wilayah=wilayah,
                provinsi=data["provinsi"],
                latitude=la,
                longitude=lo,
                jumlah_kasus=kasus,
                level_status=tentukan_status(kasus),
            )
            for wilayah, la, lo, kasus in data["titik"]
        )
        db.commit()

        if data["titik"]:
            # Sebarkan status merah ke titik sekitar dan buat rekomendasi tiap titik, sama seperti tombol proses di API.
            hasil = jalankan_pemodelan(db, project, JARAK_BAWAAN_KM)
            print(
                f"Project '{project.nama}' dibuat: {hasil['jumlah_titik']} titik, "
                f"{hasil['merah_asli']} merah asli, {hasil['merah_hasil_penyebaran']} hasil penyebaran."
            )
        else:
            print(f"Project '{project.nama}' dibuat (draft, tanpa data).")


def main() -> None:
    parser = argparse.ArgumentParser(description="Isi akun dan data contoh GeoSurveillance.")
    parser.add_argument("--tanpa-demo", action="store_true", help="hanya buat akun, tanpa project contoh")
    parser.add_argument("--reset-password", action="store_true", help="kembalikan password akun ke bawaan")
    args = parser.parse_args()

    db = SessionLocal()
    try:
        pemilik = pastikan_akun(db, args.reset_password)
        if not args.tanpa_demo:
            buat_data_contoh(db, pemilik)
    finally:
        db.close()


if __name__ == "__main__":
    main()
