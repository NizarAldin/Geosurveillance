import csv
import io
import json
import re
import zipfile

import shapefile

KOLOM_WAJIB = ["wilayah", "latitude", "longitude", "jumlah_kasus"]
MAKS_BARIS = 10_000
MAKS_KASUS_PER_TITIK = 1_000_000_000
MAKS_KESALAHAN_DITAMPILKAN = 20

AMBANG_KUNING = 50
AMBANG_MERAH = 500
AMBANG_MERAH_DEFAULT = AMBANG_MERAH
AMBANG_HIJAU_DEFAULT = AMBANG_KUNING


class CsvTidakValid(Exception):
    def __init__(self, pesan: str, kesalahan: list[str] | None = None, total_kesalahan: int = 0):
        super().__init__(pesan)
        self.pesan = pesan
        self.kesalahan = kesalahan or []
        self.total_kesalahan = total_kesalahan


def tentukan_status(
    jumlah_kasus: int,
    ambang_merah: int = AMBANG_MERAH_DEFAULT,
    ambang_hijau: int = AMBANG_HIJAU_DEFAULT,
) -> str:
    if jumlah_kasus >= ambang_merah:
        return "merah"
    if jumlah_kasus <= ambang_hijau:
        return "hijau"
    return "kuning"


def _ke_desimal(teks: object) -> float:
    return float(str(teks).strip().replace(",", "."))


def _ke_bilangan_bulat(teks: object) -> int:
    nilai = _ke_desimal(teks)
    if nilai != int(nilai):
        raise ValueError("bukan bilangan bulat")
    return int(nilai)


def _norm_key(key: str | None) -> str:
    return re.sub(r"[^a-z0-9]+", "_", (key or "").strip().lower()).strip("_")


def _ambil(row: dict[str, object], *aliases: str) -> str | None:
    for alias in aliases:
        val = row.get(alias)
        if val is not None:
            s = str(val).strip()
            if s != "":
                return s
    return None


def _normalisasi_baris(raw_row: dict[str, object], nomor: int, lat_fallback: float | None = None, lng_fallback: float | None = None) -> tuple[dict | None, str | None]:
    row = {_norm_key(k): v for k, v in raw_row.items() if k is not None}
    galat: list[str] = []

    if None in raw_row and raw_row[None]:
        galat.append("jumlah kolom lebih banyak dari header")

    id_kasus = _ambil(row, "id_kasus", "id")
    kelurahan_desa = _ambil(row, "kelurahan_desa", "kel_desa", "kelurahan", "desa", "wilayah")
    status_kasus = _ambil(row, "status_kasus", "status_kas", "status")
    tgl_kirim = _ambil(row, "tgl_kirim", "tanggal_kirim")
    jenis_kiriman = _ambil(row, "jenis_kiriman", "jns_kirim", "jenis")
    pengirim = _ambil(row, "pengirim")
    pemilik_faskes = _ambil(row, "pemilik_faskes", "pemilik_fasilitas", "pem_faskes", "faskes")
    desa = _ambil(row, "desa", "kelurahan_desa", "kel_desa")
    kecamatan = _ambil(row, "kecamatan")
    kab_kota = _ambil(row, "kab_kota", "kabupaten_kota", "kabupaten", "kota")
    provinsi = _ambil(row, "provinsi")
    spesimen = _ambil(row, "spesimen")
    lab_uji = _ambil(row, "lab_uji")
    hasil = _ambil(row, "hasil")
    dibuat_oleh = _ambil(row, "dibuat_oleh", "dibuat_olh")

    wilayah = _ambil(row, "wilayah", "kelurahan_desa", "kel_desa", "desa", "kecamatan", "kab_kota")
    if not wilayah:
        wilayah = id_kasus or f"Titik {nomor}"

    latitude = longitude = None
    raw_lat = _ambil(row, "latitude", "lat")
    raw_lng = _ambil(row, "longitude", "lng", "lon")

    try:
        latitude = _ke_desimal(raw_lat) if raw_lat is not None else lat_fallback
        if latitude is None or not -90 <= latitude <= 90:
            galat.append("latitude harus antara -90 dan 90")
    except ValueError:
        galat.append("latitude kosong atau bukan angka")

    try:
        longitude = _ke_desimal(raw_lng) if raw_lng is not None else lng_fallback
        if longitude is None or not -180 <= longitude <= 180:
            galat.append("longitude harus antara -180 dan 180")
    except ValueError:
        galat.append("longitude kosong atau bukan angka")

    raw_jml = _ambil(row, "jumlah_kasus", "jml", "jumlah")
    jumlah_kasus = 1
    if raw_jml is not None:
        try:
            jumlah_kasus = _ke_bilangan_bulat(raw_jml)
            if jumlah_kasus < 0:
                galat.append("jumlah_kasus tidak boleh negatif")
            elif jumlah_kasus > MAKS_KASUS_PER_TITIK:
                galat.append("jumlah_kasus terlalu besar")
        except (ValueError, OverflowError):
            galat.append("jml / jumlah_kasus bukan bilangan bulat")

    if galat:
        return None, f"Baris {nomor}: " + ", ".join(galat)

    return {
        "wilayah": wilayah,
        "provinsi": provinsi,
        "latitude": latitude,
        "longitude": longitude,
        "jumlah_kasus": jumlah_kasus,
        "id_kasus": id_kasus,
        "kelurahan_desa": kelurahan_desa or desa,
        "status_kasus": status_kasus,
        "tgl_kirim": tgl_kirim,
        "jenis_kiriman": jenis_kiriman,
        "pengirim": pengirim,
        "pemilik_faskes": pemilik_faskes,
        "desa": desa or kelurahan_desa,
        "kecamatan": kecamatan,
        "kab_kota": kab_kota,
        "spesimen": spesimen,
        "jml": jumlah_kasus,
        "lab_uji": lab_uji,
        "hasil": hasil,
        "dibuat_oleh": dibuat_oleh,
    }, None


def _ekstrak_centroid(coords) -> tuple[float | None, float | None]:
    """Ambil titik (lat, lng) dari koordinat GeoJSON atau hitung rata-rata centroid."""
    pts: list[tuple[float, float]] = []

    def walk(c):
        if isinstance(c, (list, tuple)) and len(c) >= 2 and isinstance(c[0], (int, float)) and isinstance(c[1], (int, float)):
            pts.append((float(c[1]), float(c[0])))
        elif isinstance(c, (list, tuple)):
            for item in c:
                walk(item)

    walk(coords)
    if not pts:
        return None, None
    return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)


def baca_csv_kasus(isi: bytes) -> list[dict]:
    try:
        teks = isi.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise CsvTidakValid("File harus berformat UTF-8. Simpan ulang dari Excel sebagai 'CSV UTF-8'.")

    if not teks.strip():
        raise CsvTidakValid("File kosong.")

    baris_header = teks.strip().splitlines()[0]
    pemisah = ";" if baris_header.count(";") > baris_header.count(",") else ","

    pembaca = csv.DictReader(io.StringIO(teks), delimiter=pemisah)
    kolom = [_norm_key(k) for k in (pembaca.fieldnames or [])]
    pembaca.fieldnames = kolom

    punya_lat = any(k in kolom for k in ("latitude", "lat"))
    punya_lng = any(k in kolom for k in ("longitude", "lng", "lon"))
    if not (punya_lat and punya_lng):
        raise CsvTidakValid(
            "Kolom koordinat LATITUDE dan LONGITUDE tidak ditemukan pada CSV."
        )

    hasil: list[dict] = []
    kesalahan: list[str] = []

    for nomor, baris in enumerate(pembaca, start=2):
        if nomor - 1 > MAKS_BARIS:
            raise CsvTidakValid(f"Maksimal {MAKS_BARIS} baris data per file.")

        nilai_baris = [v for k, v in baris.items() if k is not None]
        if all((v or "").strip() == "" for v in nilai_baris) and not baris.get(None):
            continue

        item, err = _normalisasi_baris(baris, nomor)
        if err:
            kesalahan.append(err)
        elif item is not None:
            hasil.append(item)

    if kesalahan:
        raise CsvTidakValid(
            "Ada baris yang tidak valid. Tidak ada data yang disimpan.",
            kesalahan[:MAKS_KESALAHAN_DITAMPILKAN],
            len(kesalahan),
        )
    if not hasil:
        raise CsvTidakValid("Tidak ada baris data di dalam file (hanya header).")
    return hasil


def baca_geojson_kasus(isi: bytes) -> list[dict]:
    try:
        data = json.loads(isi.decode("utf-8-sig"))
    except Exception:
        raise CsvTidakValid("File GeoJSON tidak valid atau bukan UTF-8 JSON.")

    if isinstance(data, dict) and data.get("type") == "Feature":
        features = [data]
    elif isinstance(data, dict) and data.get("type") == "FeatureCollection":
        features = data.get("features") or []
    else:
        raise CsvTidakValid("GeoJSON harus berupa FeatureCollection atau Feature.")

    if not features:
        raise CsvTidakValid("GeoJSON tidak memiliki feature data.")
    if len(features) > MAKS_BARIS:
        raise CsvTidakValid(f"Maksimal {MAKS_BARIS} feature per file.")

    hasil: list[dict] = []
    kesalahan: list[str] = []
    for idx, feat in enumerate(features, start=1):
        props = dict(feat.get("properties") or {})
        geom = feat.get("geometry") or {}
        lat_fb, lng_fb = _ekstrak_centroid(geom.get("coordinates"))
        item, err = _normalisasi_baris(props, idx, lat_fallback=lat_fb, lng_fallback=lng_fb)
        if err:
            kesalahan.append(err)
        elif item is not None:
            hasil.append(item)

    if kesalahan:
        raise CsvTidakValid(
            "Ada feature GeoJSON yang tidak valid.",
            kesalahan[:MAKS_KESALAHAN_DITAMPILKAN],
            len(kesalahan),
        )
    return hasil


def baca_shp_kasus(isi: bytes) -> list[dict]:
    has_dbf = False
    try:
        if isi[:2] == b"PK":
            with zipfile.ZipFile(io.BytesIO(isi)) as zf:
                names = zf.namelist()
                shp_name = next((n for n in names if n.lower().endswith(".shp")), None)
                dbf_name = next((n for n in names if n.lower().endswith(".dbf")), None)
                shx_name = next((n for n in names if n.lower().endswith(".shx")), None)
                if not shp_name:
                    raise CsvTidakValid("Arsip ZIP tidak berisi file .shp.")
                has_dbf = dbf_name is not None
                reader = shapefile.Reader(
                    shp=io.BytesIO(zf.read(shp_name)),
                    dbf=io.BytesIO(zf.read(dbf_name)) if dbf_name else None,
                    shx=io.BytesIO(zf.read(shx_name)) if shx_name else None,
                )
        else:
            reader = shapefile.Reader(shp=io.BytesIO(isi))
    except CsvTidakValid:
        raise
    except Exception:
        raise CsvTidakValid("File Shapefile (.shp / .zip) tidak dapat dibaca.")

    fields = [f[0] for f in reader.fields[1:]] if has_dbf else []
    shapes = reader.shapes()
    records = reader.records() if has_dbf else [[] for _ in shapes]

    if not shapes:
        raise CsvTidakValid("Shapefile tidak memiliki geometri titik.")
    if len(shapes) > MAKS_BARIS:
        raise CsvTidakValid(f"Maksimal {MAKS_BARIS} record per file.")

    hasil: list[dict] = []
    kesalahan: list[str] = []
    for idx, shp in enumerate(shapes, start=1):
        rec = records[idx - 1] if idx - 1 < len(records) else []
        props = {fields[i]: rec[i] for i in range(min(len(fields), len(rec)))}
        lat_fb = lng_fb = None
        if shp.points:
            lng_fb = sum(p[0] for p in shp.points) / len(shp.points)
            lat_fb = sum(p[1] for p in shp.points) / len(shp.points)
        item, err = _normalisasi_baris(props, idx, lat_fallback=lat_fb, lng_fallback=lng_fb)
        if err:
            kesalahan.append(err)
        elif item is not None:
            hasil.append(item)

    if kesalahan:
        raise CsvTidakValid(
            "Ada record Shapefile yang tidak valid.",
            kesalahan[:MAKS_KESALAHAN_DITAMPILKAN],
            len(kesalahan),
        )
    return hasil


def baca_file_spasial(nama_file: str, isi: bytes) -> list[dict]:
    ext = nama_file.lower().rsplit(".", 1)[-1] if "." in nama_file else ""
    if ext == "csv":
        return baca_csv_kasus(isi)
    if ext in ("geojson", "json"):
        return baca_geojson_kasus(isi)
    if ext in ("shp", "zip"):
        return baca_shp_kasus(isi)
    raise CsvTidakValid("Format tidak didukung. Unggah file .csv, .geojson, atau .shp/.zip.")
