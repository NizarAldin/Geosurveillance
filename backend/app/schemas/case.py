from pydantic import BaseModel, ConfigDict, Field


class CaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    wilayah: str
    provinsi: str
    latitude: float
    longitude: float
    jumlah_kasus: int
    level_status: str
    rekomendasi: str | None
    is_propagated: bool = False
    is_terkendali: bool = False
    id_kasus: str | None = None
    kelurahan_desa: str | None = None
    status_kasus: str | None = None
    tgl_kirim: str | None = None
    jenis_kiriman: str | None = None
    pengirim: str | None = None
    pemilik_faskes: str | None = None
    desa: str | None = None
    kecamatan: str | None = None
    kab_kota: str | None = None
    spesimen: str | None = None
    jml: int | None = None
    lab_uji: str | None = None
    hasil: str | None = None
    dibuat_oleh: str | None = None


class CaseTerkendaliUpdate(BaseModel):
    is_terkendali: bool


class CaseCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    wilayah: str = Field(min_length=1, max_length=150)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    jumlah_kasus: int = Field(ge=0, le=1_000_000_000)


class UploadResponse(BaseModel):
    project_id: int
    nama_file: str
    jumlah_titik: int
    total_kasus: int
    jumlah_merah: int
    jumlah_kuning: int = 0
    jumlah_hijau: int
    ambang_kuning: int = 50
    ambang_merah: int