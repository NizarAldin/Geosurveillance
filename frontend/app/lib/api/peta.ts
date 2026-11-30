// Public map data. Backend: routers/peta.py (only published projects are visible).
import { api, ApiError, query } from "./http";
import type {
  Kategori,
  PetaHasil,
  PetaOpsi,
  PetaRingkasan,
  PetaTitikDetail,
  PetaTitikResponse,
  Rekomendasi,
  Tingkat,
} from "../types";

export type PetaFilter = {
  q?: string;
  kategori?: Kategori;
  jenis?: string;
  provinsi?: string;
  kabupaten?: string;
  tingkat?: Tingkat;
  min_kasus?: number;
  max_kasus?: number;
};

export const getPetaOpsi = (provinsi?: string, kategori?: Kategori) =>
  api<PetaOpsi>(`/peta/opsi${query({ provinsi, kategori })}`);

export const getPetaRingkasan = (f: PetaFilter) => api<PetaRingkasan>(`/peta/ringkasan${query({ ...f })}`);

export const getPetaTitik = (f: PetaFilter = {}) => api<PetaTitikResponse>(`/peta/titik${query({ ...f })}`);

export const getPetaHasil = (f: PetaFilter, halaman: number, perHalaman = 4, tingkat?: Tingkat) =>
  api<PetaHasil>(`/peta/hasil${query({ ...f, tingkat: tingkat ?? f.tingkat, halaman, per_halaman: perHalaman })}`);

export async function getTitikDetail(id: number): Promise<PetaTitikDetail | null> {
  try {
    return await api<PetaTitikDetail>(`/peta/titik/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Null when the point does not exist or its project is not published. */
export async function getRekomendasi(id: number): Promise<Rekomendasi | null> {
  try {
    return await api<Rekomendasi>(`/peta/titik/${id}/rekomendasi`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
