"use server";

import { redirect } from "next/navigation";
import { ApiError } from "../lib/api/http";
import { login } from "../lib/api/auth";
import { createSession, destroySession } from "../lib/session";

export type LoginState = { error: string | null };

function safeNext(value: string): string {
  // Only allow same-site relative paths to avoid open redirects.
  return value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));

  try {
    await createSession(await login(username, password));
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.status === 401 ? "Username atau password salah." : error.message };
    }
    throw error;
  }

  redirect(next);
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
