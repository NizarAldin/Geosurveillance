// Server-side HTTP client for the FastAPI backend. Only import this from Server
// Components, Server Actions, or other server code. Browser code goes through the
// /api/* rewrite in next.config.ts instead.

export const API_URL = (process.env.API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

/** Turn a FastAPI error body into one readable sentence. */
export function pesanError(detail: unknown, fallback = "Terjadi kesalahan pada server."): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    // Pydantic validation errors: [{ loc: [...], msg: "Value error, ..." }]
    const msg = (detail[0] as { msg?: string } | undefined)?.msg;
    if (msg) return msg.replace(/^Value error, /, "");
  }
  if (detail && typeof detail === "object") {
    const d = detail as { pesan?: string; kesalahan?: string[]; belum_lengkap?: string[] };
    if (d.pesan) return [d.pesan, ...(d.kesalahan ?? d.belum_lengkap ?? [])].join(" ");
  }
  return fallback;
}

// A hung backend (for example a database that cannot be reached) must not leave the UI waiting forever.
const TIMEOUT_MS = 15_000;

type Options = Omit<RequestInit, "headers"> & {
  token?: string;
  headers?: Record<string, string>;
};

export async function api<T>(path: string, { token, headers, ...init }: Options = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...init,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      console.error(`[api] ${path} tidak merespons dalam ${TIMEOUT_MS / 1000} detik`);
      throw new ApiError(0, "Backend tidak merespons. Periksa terminal backend (biasanya koneksi database bermasalah).");
    }
    throw new ApiError(0, "Server tidak dapat dihubungi. Pastikan backend berjalan.");
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  if (!response.ok) {
    if (response.status >= 500) {
      // The backend itself crashed. Its traceback is in the backend terminal; keep the UI message useful.
      console.error(`[api] ${init.method ?? "GET"} ${path} -> ${response.status}: ${text.slice(0, 300)}`);
      throw new ApiError(
        response.status,
        `Backend mengalami error (HTTP ${response.status}). Lihat terminal backend untuk detailnya.`,
      );
    }
    const detail = (body as { detail?: unknown } | null)?.detail ?? body;
    throw new ApiError(response.status, pesanError(detail), detail);
  }
  return body as T;
}

export function jsonBody(data: unknown): Pick<RequestInit, "body"> & { headers: Record<string, string> } {
  return { body: JSON.stringify(data), headers: { "Content-Type": "application/json" } };
}

/** Query string from only the defined, non-empty values. */
export function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value) !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
