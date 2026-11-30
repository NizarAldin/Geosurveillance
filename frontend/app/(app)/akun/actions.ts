"use server";

import { revalidatePath } from "next/cache";
import { gantiPassword, updateProfil, uploadAvatar } from "../../lib/api/account";
import { requireSession } from "../../lib/session";

export type ProfileFormState = { status: "idle" | "saved" | "error"; message: string };

export async function updateProfileAction(
  _prev: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const session = await requireSession("/akun");

  const result = await updateProfil(session.token, {
    username: String(formData.get("username") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    bio: String(formData.get("bio") ?? "").trim(),
  });
  if (!result.ok) return { status: "error", message: result.error };

  revalidatePath("/akun"); // refresh the name shown in the top bar and the side card
  return { status: "saved", message: "Perubahan disimpan." };
}

export type PasswordFormState = { status: "idle" | "saved" | "error"; message: string };

export async function changePasswordAction(
  _prev: PasswordFormState,
  formData: FormData,
): Promise<PasswordFormState> {
  const session = await requireSession("/akun");

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (newPassword.length < 8) {
    return { status: "error", message: "Password baru minimal 8 karakter." };
  }
  if (newPassword !== confirmPassword) {
    return { status: "error", message: "Konfirmasi password tidak sama." };
  }

  const result = await gantiPassword(session.token, { passwordLama: currentPassword, passwordBaru: newPassword });
  return result.ok
    ? { status: "saved", message: "Password diganti." }
    : { status: "error", message: result.error };
}

export type AvatarState = { status: "idle" | "saved" | "error"; message: string };

export async function uploadAvatarAction(_prev: AvatarState, formData: FormData): Promise<AvatarState> {
  const session = await requireSession("/akun");

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Pilih foto terlebih dahulu." };
  }

  const result = await uploadAvatar(session.token, file);
  if (!result.ok) return { status: "error", message: result.error };

  revalidatePath("/akun");
  return { status: "saved", message: "Foto profil diperbarui." };
}
