import { api, jsonBody } from "./http";

/** POST /auth/login. Returns the JWT. Throws ApiError (401 = wrong username or password). */
export async function login(username: string, password: string): Promise<string> {
  const result = await api<{ access_token: string }>("/auth/login", {
    method: "POST",
    ...jsonBody({ username, password }),
  });
  return result.access_token;
}
