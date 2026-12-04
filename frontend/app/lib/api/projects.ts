// Projects API — server-side client. All accounts are admin, all project management goes through /owner/project.
import { api, jsonBody } from "./http";
import type {
  HitungStatusResult,
  OwnerDashboard,
  ProjectCase,
  ProjectRingkas,
  ProjectResume,
  ProjectResponse,
  ProsesPemodelanResult,
  RekomendasiInput,
  RekomendasiOwner,
  StatusProject,
} from "../types";

// ── Types ────────────────────────────────────────────────────────────────────

export type ListProjectsParams = {
  query?: string;
  status?: StatusProject;
};

export type ProjectCreateInput = {
  nama: string;
  deskripsi?: string | null;
};

export type ProjectLokasiInput = {
  kategori: "penyakit" | "bencana";
  provinsi: string;
  kabupaten: string;
  jenis?: string | null;
  latitude: number;
  longitude: number;
  radius_km: number;
};

export type CaseCreateInput = {
  wilayah: string;
  latitude: number;
  longitude: number;
  jumlah_kasus: number;
};

export type UploadResponse = {
  project_id: number;
  nama_file: string;
  jumlah_titik: number;
  total_kasus: number;
  jumlah_merah: number;
  jumlah_hijau: number;
  ambang_merah: number;
};

export type ProsesResult = ProsesPemodelanResult;

// ── Dashboard ─────────────────────────────────────────────────────────────────

export function getOwnerDashboard(token: string): Promise<OwnerDashboard> {
  return api<OwnerDashboard>("/owner/dashboard", { token });
}

/** Lists all projects; search and status filtering applied client-side. */
export async function listProjects(
  token: string,
  params: ListProjectsParams = {},
): Promise<ProjectRingkas[]> {
  const { projects } = await getOwnerDashboard(token);
  const query = params.query?.trim().toLowerCase();
  return projects.filter(
    (p) =>
      (!query ||
        p.nama.toLowerCase().includes(query) ||
        (p.kabupaten ?? "").toLowerCase().includes(query) ||
        (p.provinsi ?? "").toLowerCase().includes(query) ||
        (p.jenis ?? "").toLowerCase().includes(query)) &&
      (!params.status || p.status === params.status),
  );
}

// ── Project CRUD ──────────────────────────────────────────────────────────────

/** Step 1 of wizard: create a new draft project. */
export function createProject(
  token: string,
  data: ProjectCreateInput,
): Promise<ProjectResponse> {
  return api<ProjectResponse>("/owner/project", {
    token,
    method: "POST",
    ...jsonBody(data),
  });
}

/** Update project name & description. */
export function updateProject(
  token: string,
  id: number,
  data: ProjectCreateInput,
): Promise<ProjectResponse> {
  return api<ProjectResponse>(`/owner/project/${id}`, {
    token,
    method: "PUT",
    ...jsonBody(data),
  });
}

/** Step 2 of wizard: set location, kategori, jenis, and center pin. */
export function setProjectLokasi(
  token: string,
  id: number,
  data: ProjectLokasiInput,
): Promise<ProjectResponse> {
  return api<ProjectResponse>(`/owner/project/${id}/lokasi`, {
    token,
    method: "PUT",
    ...jsonBody(data),
  });
}

/** Fetch the full project object (for continuing a draft or detail page). */
export function getProject(
  token: string,
  id: number,
): Promise<ProjectResponse> {
  return api<ProjectResponse>(`/owner/project/${id}`, { token });
}

/** Step 3: upload a CSV file of case data. */
export function uploadProjectCSV(
  token: string,
  id: number,
  file: File,
): Promise<UploadResponse> {
  const form = new FormData();
  form.append("file", file);
  return api<UploadResponse>(`/project/${id}/upload`, {
    token,
    method: "POST",
    body: form,
  });
}

/** Step 4: publish the project (draft → terbit). */
export function publishProject(
  token: string,
  id: number,
): Promise<ProjectResponse> {
  return api<ProjectResponse>(`/owner/project/${id}/publish`, {
    token,
    method: "POST",
  });
}

/** Unpublish a project back to draft. */
export function unpublishProject(
  token: string,
  id: number,
): Promise<ProjectResponse> {
  return api<ProjectResponse>(`/owner/project/${id}/unpublish`, {
    token,
    method: "POST",
  });
}

/** Permanently delete a project and all its cases. */
export function deleteProject(token: string, id: number): Promise<void> {
  return api<void>(`/owner/project/${id}`, { token, method: "DELETE" });
}

// ── Resume ────────────────────────────────────────────────────────────────────

/** Step 4 (Resume): summary of the project before publishing. */
export function getProjectResume(
  token: string,
  id: number,
): Promise<ProjectResume> {
  return api<ProjectResume>(`/owner/project/${id}/resume`, { token });
}

// ── Cases (titik) ─────────────────────────────────────────────────────────────

export function getProjectCases(
  token: string,
  id: number,
): Promise<ProjectCase[]> {
  return api<ProjectCase[]>(`/owner/project/${id}/titik`, { token });
}

export function addProjectCase(
  token: string,
  id: number,
  data: CaseCreateInput,
): Promise<ProjectCase> {
  return api<ProjectCase>(`/owner/project/${id}/titik`, {
    token,
    method: "POST",
    ...jsonBody(data),
  });
}

export function deleteProjectCase(
  token: string,
  id: number,
  caseId: number,
): Promise<void> {
  return api<void>(`/owner/project/${id}/titik/${caseId}`, {
    token,
    method: "DELETE",
  });
}

export function setCaseTerkendali(
  token: string,
  id: number,
  caseId: number,
  isTerkendali: boolean,
): Promise<ProjectCase> {
  return api<ProjectCase>(`/owner/project/${id}/titik/${caseId}/terkendali`, {
    token,
    method: "PATCH",
    ...jsonBody({ is_terkendali: isTerkendali }),
  });
}

// ── Pemodelan ─────────────────────────────────────────────────────────────────

export function processProject(
  token: string,
  id: number,
  jarakKm = 5,
): Promise<ProsesResult> {
  return api<ProsesResult>(
    `/owner/project/${id}/proses?jarak_km=${jarakKm}`,
    { token, method: "POST" },
  );
}

export function recalculateCaseStatus(
  token: string,
  id: number,
  ambangMerah = 500,
  ambangHijau = 50,
): Promise<HitungStatusResult> {
  return api<HitungStatusResult>(
    `/owner/project/${id}/hitung-status?ambang_merah=${ambangMerah}&ambang_hijau=${ambangHijau}`,
    { token, method: "POST" },
  );
}

export function getCaseRekomendasi(
  token: string,
  id: number,
  caseId: number,
): Promise<RekomendasiOwner> {
  return api<RekomendasiOwner>(
    `/owner/project/${id}/titik/${caseId}/rekomendasi`,
    { token },
  );
}

export function saveCaseRekomendasi(
  token: string,
  id: number,
  caseId: number,
  data: RekomendasiInput,
): Promise<RekomendasiOwner> {
  return api<RekomendasiOwner>(
    `/owner/project/${id}/titik/${caseId}/rekomendasi`,
    { token, method: "PUT", ...jsonBody(data) },
  );
}

export function resetCaseRekomendasi(
  token: string,
  id: number,
  caseId: number,
): Promise<void> {
  return api<void>(
    `/owner/project/${id}/titik/${caseId}/rekomendasi`,
    { token, method: "DELETE" },
  );
}
