# GeoSurveillance

```
backend/    FastAPI + PostgreSQL + Alembic
frontend/   Next.js (App Router)
```

## Run it

Two terminals.

**1. Backend** (from `backend/`)

```bash
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env              # fill DATABASE_URL and SECRET_KEY
python -m alembic upgrade head
python scripts/seed.py            # creates the SuperNoodle account + demo data (--tanpa-demo for the account only)
python -m uvicorn app.main:app --reload
```

API docs: http://127.0.0.1:8000/docs

**2. Frontend** (from `frontend/`)

```bash
npm install
npm run dev
```

Open http://localhost:3000 and press **Login**.

| Username | Password |
| --- | --- |
| `SuperNoodle` | `Fireplace1` |

The account comes from `backend/scripts/seed.py`. Change the password on the Akun page before using the app anywhere but your own computer.

`frontend/.env.local` needs `API_URL=http://127.0.0.1:8000` (copy `frontend/.env.example`). Change it if the backend runs elsewhere.

## How the two are connected

The browser only talks to Next.js. `frontend/next.config.ts` forwards every `/api/*` request to the backend
(`/api/peta/titik` becomes `http://127.0.0.1:8000/peta/titik`). That means no CORS setup and one place to change the backend address.
Pages fetch data on the server through the typed client in `frontend/app/lib/api/` (it talks to `API_URL` directly); the browser only uses the `/api/*` proxy for the Kabupaten dropdown and map-related requests.

## Login

There is no register page. Login posts `username` + `password` to `POST /auth/login`; the returned JWT is kept in an httpOnly cookie (`geo_token`) and sent to the backend as a Bearer token. `username` also accepts the account's email. `POST /auth/register` still exists on the backend; remove it if you do not want open sign-up.

## Where each page gets its data

| Page | Backend endpoints |
| --- | --- |
| Dashboard | `GET /beranda/publik`, `/beranda/filter`, `/owner/dashboard`, `/peta/titik`, `/peta/hasil` |
| Project | `GET /owner/dashboard` |
| Akun | `GET/PUT /owner/profile`, `PUT /owner/profile/password`, `POST /owner/profile/avatar` |

## Map page (`/peta`)

| Feature | Backend endpoint |
| --- | --- |
| Peta Persebaran Penyakit / Bencana (Kategori select) | `GET /peta/titik?kategori=` |
| Filter Wilayah (Provinsi, Kabupaten) and Kategori Kasus (Kategori, Jenis), plus the search box | `GET /peta/opsi`, `/peta/titik`, `/peta/hasil` |
| Legend counts, "Sinkronisasi" time | `GET /peta/titik`, `/peta/ringkasan` |
| "Rekomendasi Tindakan Publik" popup (click a marker or "Lihat Aksi") | `GET /peta/titik/{id}/rekomendasi` |
| Results table with pagination | `GET /peta/hasil` |

Filters apply when you press **Terapkan** / **Cari** and are written to the URL, so a filtered map can be shared:
`/peta?kategori=bencana&provinsi=Jawa%20Barat`.

The map uses Leaflet and OpenStreetMap tiles (free, no account or API key). OSM's public tile server suits small traffic;
for heavy traffic switch `TILE_URL` in `frontend/app/_components/GeoMap.tsx` to another free tile provider or host your own.
