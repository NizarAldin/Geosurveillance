"use server";

import { revalidatePath } from "next/cache";
import { ApiError } from "../../lib/api/http";
import {
  addProjectCase,
  createProject,
  deleteProject,
  deleteProjectCase,
  getCaseRekomendasi,
  getProject,
  getProjectCases,
  getProjectResume,
  processProject,
  publishProject,
  recalculateCaseStatus,
  resetCaseRekomendasi,
  saveCaseRekomendasi,
  setCaseTerkendali,
  setProjectLokasi,
  unpublishProject,
  updateProject,
  uploadProjectCSV,
  type CaseCreateInput,
  type ProjectCreateInput,
  type ProjectLokasiInput,
  type ProsesResult,
  type UploadResponse,
} from "../../lib/api/projects";
import { requireSession } from "../../lib/session";
import type {
  HitungStatusResult,
  ProjectCase,
  ProjectResponse,
  ProjectResume,
  RekomendasiInput,
  RekomendasiOwner,
} from "../../lib/types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }
}

function revalidateProjectPaths(id?: number) {
  revalidatePath("/dashboard");
  revalidatePath("/project");
  revalidatePath("/peta");
  if (id !== undefined) {
    revalidatePath(`/project/${id}`);
  }
}

export async function createProjectAction(
  input: ProjectCreateInput,
): Promise<ActionResult<ProjectResponse>> {
  const session = await requireSession("/project/new");
  return runAction(async () => {
    const project = await createProject(session.token, input);
    revalidateProjectPaths(project.id);
    return project;
  });
}

export async function updateProjectAction(
  id: number,
  input: ProjectCreateInput,
): Promise<ActionResult<ProjectResponse>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const project = await updateProject(session.token, id, input);
    revalidateProjectPaths(id);
    return project;
  });
}

export async function setProjectLokasiAction(
  id: number,
  input: ProjectLokasiInput,
): Promise<ActionResult<ProjectResponse>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const project = await setProjectLokasi(session.token, id, input);
    revalidateProjectPaths(id);
    return project;
  });
}

export async function uploadProjectCsvAction(
  id: number,
  formData: FormData,
): Promise<
  ActionResult<{ upload: UploadResponse; project: ProjectResponse; cases: ProjectCase[]; resume: ProjectResume }>
> {
  const session = await requireSession(`/project/${id}`);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Pilih file CSV, GeoJSON, atau SHP terlebih dahulu." };
  }
  return runAction(async () => {
    const upload = await uploadProjectCSV(session.token, id, file);
    const [project, cases, resume] = await Promise.all([
      getProject(session.token, id),
      getProjectCases(session.token, id),
      getProjectResume(session.token, id),
    ]);
    revalidateProjectPaths(id);
    return { upload, project, cases, resume };
  });
}

export async function addProjectCaseAction(
  id: number,
  input: CaseCreateInput,
): Promise<ActionResult<{ created: ProjectCase; cases: ProjectCase[]; resume: ProjectResume }>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const created = await addProjectCase(session.token, id, input);
    const [cases, resume] = await Promise.all([
      getProjectCases(session.token, id),
      getProjectResume(session.token, id),
    ]);
    revalidateProjectPaths(id);
    return { created, cases, resume };
  });
}

export async function deleteProjectCaseAction(
  id: number,
  caseId: number,
): Promise<ActionResult<{ cases: ProjectCase[]; resume: ProjectResume }>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    await deleteProjectCase(session.token, id, caseId);
    const [cases, resume] = await Promise.all([
      getProjectCases(session.token, id),
      getProjectResume(session.token, id),
    ]);
    revalidateProjectPaths(id);
    return { cases, resume };
  });
}

export async function setCaseTerkendaliAction(
  id: number,
  caseId: number,
  isTerkendali: boolean,
): Promise<ActionResult<{ updated: ProjectCase; cases: ProjectCase[]; resume: ProjectResume }>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const updated = await setCaseTerkendali(session.token, id, caseId, isTerkendali);
    const [cases, resume] = await Promise.all([
      getProjectCases(session.token, id),
      getProjectResume(session.token, id),
    ]);
    revalidateProjectPaths(id);
    return { updated, cases, resume };
  });
}

export async function processProjectAction(
  id: number,
  jarakKm = 5,
): Promise<ActionResult<{ result: ProsesResult; cases: ProjectCase[]; resume: ProjectResume }>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const result = await processProject(session.token, id, jarakKm);
    const [cases, resume] = await Promise.all([
      getProjectCases(session.token, id),
      getProjectResume(session.token, id),
    ]);
    revalidateProjectPaths(id);
    return { result, cases, resume };
  });
}

export async function getProjectResumeAction(id: number): Promise<ActionResult<ProjectResume>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(() => getProjectResume(session.token, id));
}

export async function publishProjectAction(id: number): Promise<ActionResult<ProjectResponse>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const project = await publishProject(session.token, id);
    revalidateProjectPaths(id);
    return project;
  });
}

export async function unpublishProjectAction(id: number): Promise<ActionResult<ProjectResponse>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const project = await unpublishProject(session.token, id);
    revalidateProjectPaths(id);
    return project;
  });
}

export async function deleteProjectAction(id: number): Promise<ActionResult<void>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    await deleteProject(session.token, id);
    revalidateProjectPaths();
  });
}

export async function recalculateCaseStatusAction(
  id: number,
  ambangMerah = 500,
  ambangHijau = 50,
): Promise<ActionResult<{ result: HitungStatusResult; cases: ProjectCase[]; resume: ProjectResume }>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const result = await recalculateCaseStatus(session.token, id, ambangMerah, ambangHijau);
    const [cases, resume] = await Promise.all([
      getProjectCases(session.token, id),
      getProjectResume(session.token, id),
    ]);
    revalidateProjectPaths(id);
    return { result, cases, resume };
  });
}

export async function getCaseRekomendasiAction(
  id: number,
  caseId: number,
): Promise<ActionResult<RekomendasiOwner>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(() => getCaseRekomendasi(session.token, id, caseId));
}

export async function saveCaseRekomendasiAction(
  id: number,
  caseId: number,
  input: RekomendasiInput,
): Promise<ActionResult<RekomendasiOwner>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    const data = await saveCaseRekomendasi(session.token, id, caseId, input);
    revalidateProjectPaths(id);
    return data;
  });
}

export async function resetCaseRekomendasiAction(
  id: number,
  caseId: number,
): Promise<ActionResult<RekomendasiOwner>> {
  const session = await requireSession(`/project/${id}`);
  return runAction(async () => {
    await resetCaseRekomendasi(session.token, id, caseId);
    const data = await getCaseRekomendasi(session.token, id, caseId);
    revalidateProjectPaths(id);
    return data;
  });
}
