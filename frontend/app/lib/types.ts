// Data shapes returned by the FastAPI backend (backend/app/schemas and routers).
// Field names follow the backend on purpose, so there is one vocabulary end to end.

export type Kategori = "penyakit" | "bencana";
export type StatusProject = "draft" | "terbit";
export type Tingkat = "rendah" | "sedang" | "tinggi";

/** GET /owner/profile */
export type Profil = {
  id: number;
  username: string | null;
  email: string;
  phone: string | null;
  bio: string | null;
  /** Path on the backend, e.g. /uploads/avatars/3_ab12.png. Use avatarSrc() to display it. */
  avatar_url: string | null;
  created_at: string | null;
};

export type UpdateProfilInput = {
  username: string;
  email: string;
  phone: string;
  bio: string;
};

/** One row of GET /owner/dashboard */
export type ProjectRingkas = {
  id: number;
  owner_username?: string | null;
  nama: string;
  deskripsi: string | null;
  kategori: Kategori | null;
  provinsi: string | null;
  kabupaten: string | null;
  jenis: string | null;
  latitude: number | null;
  longitude: number | null;
  radius_km: number | null;
  status: StatusProject;
  nama_file: string | null;
  data_diperbarui_pada: string | null;
  created_at: string;
  jumlah_titik: number;
  total_kasus: number;
  jumlah_merah: number;
};

export type ProjectResponse = {
  id: number;
  nama: string;
  deskripsi: string | null;
  kategori: Kategori | null;
  provinsi: string | null;
  kabupaten: string | null;
  jenis: string | null;
  latitude: number | null;
  longitude: number | null;
  radius_km: number | null;
  status: StatusProject;
  nama_file: string | null;
  data_diperbarui_pada: string | null;
  created_at: string;
};

export type ProjectResume = {
  id: number;
  nama: string;
  deskripsi: string | null;
  status: StatusProject;
  lokasi: {
    kategori: Kategori | null;
    jenis: string | null;
    provinsi: string | null;
    kabupaten: string | null;
    latitude: number | null;
    longitude: number | null;
    radius_km: number | null;
    lengkap: boolean;
  };
  file: {
    nama_file: string | null;
    diperbarui_pada: string | null;
    jumlah_titik: number;
    total_kasus: number;
    jumlah_merah: number;
    jumlah_hijau: number;
    ambang_merah: number;
  };
  siap_terbit: boolean;
  belum_lengkap: string[];
};

export type ProjectCase = {
  id: number;
  wilayah: string;
  provinsi: string;
  latitude: number;
  longitude: number;
  jumlah_kasus: number;
  level_status: string;
  rekomendasi: string | null;
  is_propagated?: boolean;
  is_terkendali?: boolean;
  id_kasus?: string | null;
  kelurahan_desa?: string | null;
  status_kasus?: string | null;
  tgl_kirim?: string | null;
  jenis_kiriman?: string | null;
  pengirim?: string | null;
  pemilik_faskes?: string | null;
  desa?: string | null;
  kecamatan?: string | null;
  kab_kota?: string | null;
  spesimen?: string | null;
  jml?: number | null;
  lab_uji?: string | null;
  hasil?: string | null;
  dibuat_oleh?: string | null;
};

export type ProsesPemodelanResult = {
  jarak_km: number;
  jumlah_titik: number;
  merah_asli: number;
  merah_hasil_penyebaran: number;
  hijau: number;
  titik_direkomendasi: number;
  dilewati_manual: number;
};

export type HitungStatusResult = {
  ambang_merah: number;
  ambang_hijau: number;
  jumlah_titik: number;
  jumlah_merah: number;
  jumlah_kuning: number;
  jumlah_hijau: number;
};

export type RekomendasiOwner = {
  case_id: number;
  wilayah: string;
  sumber: string;
  peringatan: string | null;
  tindakan: string[];
};

export type RekomendasiInput = {
  peringatan: string | null;
  tindakan: string[];
};

export type OwnerDashboard = {
  username: string | null;
  total_project: number;
  projects: ProjectRingkas[];
};

/** GET /beranda/publik */
export type BerandaKategori = {
  kategori: Kategori;
  jumlah_project: number;
  jumlah_titik: number;
  titik_waspada_tinggi: number;
};

export type BerandaPublik = {
  total_terpantau: number;
  titik_waspada_tinggi: number;
  area_siaga_bencana: number;
  wilayah_status_aman: number;
  kategori: BerandaKategori[];
};

/** GET /beranda/filter */
export type BerandaProject = {
  id: number;
  nama: string;
  kategori: Kategori | null;
  provinsi: string | null;
  kabupaten: string | null;
  jumlah_titik: number;
  total_kasus: number;
  jumlah_merah: number;
  deskripsi: string | null;
  jenis: string | null;
  diperbarui_pada: string | null;
  pemilik: string | null;
};

/** GET /peta/opsi */
export type PetaOpsi = {
  kategori: Kategori[];
  jenis: string[];
  tingkat: string[];
  provinsi: string[];
  kabupaten: string[];
};

/** GET /peta/ringkasan */
export type PetaRingkasan = {
  kategori: Kategori | null;
  jenis: string | null;
  satuan: string;
  jumlah_project: number;
  total_titik: number;
  total_kasus: number;
  legenda: { rendah: number; tinggi: number };
  diperbarui_pada: string | null;
};

export type PetaTitik = {
  id: number;
  project_id: number;
  wilayah: string;
  latitude: number;
  longitude: number;
  jumlah_kasus: number;
  tingkat: Tingkat;
  hasil_penyebaran: boolean;
  is_terkendali?: boolean;
  kategori?: Kategori;
  jenis?: string | null;
  kabupaten_kota?: string | null;
  provinsi?: string | null;
  rekomendasi?: {
    sumber: string;
    peringatan: string | null;
    tindakan: string[];
  };
};

export type PetaProject = {
  id: number;
  nama: string;
  kategori: Kategori | null;
  jenis: string | null;
  provinsi: string | null;
  kabupaten: string | null;
  pusat_latitude: number | null;
  pusat_longitude: number | null;
  radius_km: number | null;
};

/** GET /peta/titik */
export type PetaTitikResponse = {
  kategori?: Kategori;
  legenda: { rendah: number; sedang?: number; tinggi: number };
  total_titik: number;
  projects: PetaProject[];
  titik: PetaTitik[];
};

/** GET /peta/titik/{id} */
export type PetaTitikDetail = {
  id: number;
  wilayah: string;
  kabupaten_kota: string | null;
  provinsi: string | null;
  kategori: Kategori;
  jenis: string | null;
  kategori_label: string | null;
  satuan: string;
  latitude: number;
  longitude: number;
  jumlah_kasus: number;
  tingkat: Tingkat;
  is_terkendali?: boolean;
  status: string;
  hasil_penyebaran: boolean;
  asal_penyebaran: {
    id: number;
    wilayah: string;
    jarak_km: number;
  } | null;
  peringkat: number;
  total_titik_project: number;
  proporsi_kasus_persen: number;
  jarak_dari_pusat_km: number | null;
  di_dalam_radius: boolean | null;
  project: {
    id: number;
    nama: string;
    deskripsi: string | null;
    pusat_latitude: number | null;
    pusat_longitude: number | null;
    radius_km: number | null;
    total_kasus: number;
    data_diperbarui_pada: string | null;
  };
  rekomendasi: {
    sumber: string;
    peringatan: string | null;
    tindakan: string[];
  };
  dicatat_pada: string | null;
};

export type PetaHasilItem = {
  id: number;
  project_id: number;
  wilayah: string;
  kabupaten_kota: string | null;
  provinsi: string | null;
  kategori: Kategori | null;
  jenis: string | null;
  kategori_label: string | null;
  satuan: string;
  total_kasus: number;
  tingkat: Tingkat;
  is_terkendali?: boolean;
  status: string;
};

/** GET /peta/hasil */
export type PetaHasil = {
  total_kecamatan_terpantau: number;
  halaman: number;
  per_halaman: number;
  total_halaman: number;
  items: PetaHasilItem[];
};

/** GET /peta/titik/{id}/rekomendasi */
export type Rekomendasi = {
  id: number;
  wilayah: string;
  kategori: Kategori;
  jumlah_kasus: number;
  tingkat: Tingkat;
  is_terkendali?: boolean;
  status: string;
  sumber: string;
  peringatan: string | null;
  tindakan: string[];
};
