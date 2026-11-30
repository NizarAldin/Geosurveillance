import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError } from "./api/http";
import type { Profil } from "./types";

// The login session is the backend's own JWT, kept in an httpOnly cookie so browser
// scripts cannot read it. The backend issues it (POST /auth/login) and verifies it.
const COOKIE_NAME = "geo_token";
const MAX_AGE_SECONDS = 60 * 60 * 24; // matches the backend token lifetime (1 day)

export type Session = {
  token: string;
  username: string;
  email: string;
  avatarUrl: string | null;
};

export async function createSession(token: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/** Token from the cookie, for server code that calls the backend on the user's behalf. */
export async function getToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE_NAME)?.value ?? null;
}

/**
 * The logged-in user, or null. The token is checked against the backend on every request
 * (so an expired or invalid token simply counts as logged out). React's cache() makes
 * layouts and pages in one request share a single backend call.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = await getToken();
  if (!token) return null;

  try {
    const profil = await api<Profil>("/owner/profile", { token });
    return {
      token,
      username: profil.username || profil.email,
      email: profil.email,
      avatarUrl: profil.avatar_url,
    };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return null; // 401 (bad/expired token) or backend unreachable
  }
});

/** Use in a layout/page that needs a logged-in user. Redirects to /login otherwise. */
export async function requireSession(next: string): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(next)}`);
  return session;
}
