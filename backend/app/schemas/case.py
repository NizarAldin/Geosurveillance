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
    jumlah_hijau: int
    ambang_merah: int