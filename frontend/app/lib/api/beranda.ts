// Public home statistics. Backend: routers/beranda.py (only published projects count).
import { api } from "./http";
import type { BerandaProject, BerandaPublik } from "../types";

/** GET /beranda/publik */
export function getBerandaPublik(): Promise<BerandaPublik> {
  return api<BerandaPublik>("/beranda/publik");
}

/** GET /beranda/filter. Published projects, newest first. */
export async function getProjectTerbit(): Promise<BerandaProject[]> {
  const result = await api<{ results: BerandaProject[] }>("/beranda/filter");
  return result.results;
}
