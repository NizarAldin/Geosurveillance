// The logged-in user's account. Backend: routers/profil.py, mounted at /owner/profile.
import { api, ApiError, jsonBody } from "./http";
import type { Profil, UpdateProfilInput } from "../types";

/** The backend has no role column: every account is a project owner. */
export const ROLE_LABEL = "Owner";

/** GET /owner/profile */
export function getProfil(token: string): Promise<Profil> {
  return api<Profil>("/owner/profile", { token });
}

export type Result = { ok: true } | { ok: false; error: string };

function gagal(error: unknown): Result {
  if (error instanceof ApiError) return { ok: false, error: error.message };
  throw error;
}

/** PUT /owner/profile. Empty phone/bio clear the value; the backend validates everything. */
export async function updateProfil(token: string, input: UpdateProfilInput): Promise<Result> {
  try {
    await api<Profil>("/owner/profile", { token, method: "PUT", ...jsonBody(input) });
    return { ok: true };
  } catch (error) {
    return gagal(error);
  }
}

/** PUT /owner/profile/password */
export async function gantiPassword(
  token: string,
  input: { passwordLama: string; passwordBaru: string },
): Promise<Result> {
  try {
    await api<void>("/owner/profile/password", {
      token,
      method: "PUT",
      ...jsonBody({ password_lama: input.passwordLama, password_baru: input.passwordBaru }),
    });
    return { ok: true };
  } catch (error) {
    return gagal(error);
  }
}

/** POST /owner/profile/avatar (JPG, PNG or WEBP, max 2 MB) */
export async function uploadAvatar(token: string, file: File): Promise<Result> {
  const body = new FormData();
  body.set("file", file);
  try {
    await api<Profil>("/owner/profile/avatar", { token, method: "POST", body });
    return { ok: true };
  } catch (error) {
    return gagal(error);
  }
}

/** Browser-facing address of an avatar (served by the backend, proxied through /api). */
export function avatarSrc(avatarUrl: string | null | undefined): string | null {
  return avatarUrl ? `/api${avatarUrl}` : null;
}

