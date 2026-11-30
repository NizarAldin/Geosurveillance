"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import GeoMap from "../../../_components/GeoMap";
import { angka } from "../../../lib/format";
import type { Kategori, ProjectCase, ProjectResponse, ProjectResume } from "../../../lib/types";
import {
  addProjectCaseAction,
  createProjectAction,
  deleteProjectCaseAction,
  getProjectResumeAction,
  processProjectAction,
  publishProjectAction,
  setProjectLokasiAction,
  updateProjectAction,
  uploadProjectCsvAction,
} from "../actions";
import styles from "./wizard.module.css";

const JENIS_SUGGESTIONS: Record<Kategori, string[]> = {
  penyakit: ["DBD", "ISPA", "Malaria", "Campak", "Diare", "TBC"],
  bencana: ["Banjir", "Tanah Longsor", "Gempa Bumi", "Karhutla", "Angin Puting Beliung"],
};

const STEPS = [
  { num: 1, label: "Profil Proyek", hint: "Nama & deskripsi" },
  { num: 2, label: "Design Lokasi", hint: "Kategori, wilayah & peta" },
  { num: 3, label: "Data Kasus", hint: "Upload CSV / input titik" },
  { num: 4, label: "Resume & Terbit", hint: "Cek & publikasikan" },
] as const;

type Props = {
  initialProject?: ProjectResponse | null;
  initialCases?: ProjectCase[];
  initialResume?: ProjectResume | null;
};

function initialStepFor(p?: ProjectResponse | null, casesCount = 0): number {
  if (!p) return 1;
  if (!p.kategori || !p.provinsi || p.latitude == null || p.longitude == null) return 2;
  if (casesCount === 0) return 3;
  return 4;
}

export default function ProjectWizard({
  initialProject = null,
  initialCases = [],
  initialResume = null,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [project, setProject] = useState<ProjectResponse | null>(initialProject);
  const [cases, setCases] = useState<ProjectCase[]>(initialCases);
  const [resume, setResume] = useState<ProjectResume | null>(initialResume);
  const [step, setStep] = useState<number>(() => initialStepFor(initialProject, initialCases.length));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Step 1 state
  const [nama, setNama] = useState(initialProject?.nama ?? "");
  const [deskripsi, setDeskripsi] = useState(initialProject?.deskripsi ?? "");

  // Step 2 state
  const [kategori, setKategori] = useState<Kategori>(initialProject?.kategori ?? "penyakit");
  const [jenis, setJenis] = useState(initialProject?.jenis ?? "");
  const [provinsi, setProvinsi] = useState(initialProject?.provinsi ?? "");
  const [kabupaten, setKabupaten] = useState(initialProject?.kabupaten ?? "");
  const [latitude, setLatitude] = useState<string>(
    initialProject?.latitude != null ? String(initialProject.latitude) : "-6.2088",
  );
  const [longitude, setLongitude] = useState<string>(
    initialProject?.longitude != null ? String(initialProject.longitude) : "106.8456",
  );
  const [radiusKm, setRadiusKm] = useState<string>(
    initialProject?.radius_km != null ? String(initialProject.radius_km) : "15",
  );

  // Step 3 manual case & modeling state
  const [manualWilayah, setManualWilayah] = useState("");
  const [manualLat, setManualLat] = useState("-6.21");
  const [manualLng, setManualLng] = useState("106.85");
  const [manualKasus, setManualKasus] = useState("12");
  const [jarakModelKm, setJarakModelKm] = useState("5");

  const parsedLat = Number(latitude);
  const parsedLng = Number(longitude);
  const parsedRadius = Number(radiusKm);
  const validPickCenter =
    Number.isFinite(parsedLat) && Number.isFinite(parsedLng)
      ? {
          lat: parsedLat,
          lng: parsedLng,
          radiusKm: Number.isFinite(parsedRadius) && parsedRadius > 0 ? parsedRadius : null,
        }
      : null;

  function clearMessages() {
    setError(null);
    setNotice(null);
  }

  function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    if (!nama.trim()) {
      setError("Nama proyek wajib diisi.");
      return;
    }

    startTransition(async () => {
      const payload = { nama: nama.trim(), deskripsi: deskripsi.trim() || null };
      const res = project
        ? await updateProjectAction(project.id, payload)
        : await createProjectAction(payload);

      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProject(res.data);
      setNotice(project ? "Profil proyek diperbarui." : "Draft proyek dibuat.");
      setStep(2);
    });
  }

  function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    clearMessages();

    if (!provinsi.trim() || !kabupaten.trim()) {
      setError("Provinsi dan Kabupaten/Kota wajib diisi.");
      return;
    }
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setError("Latitude harus berupa angka antara -90 sampai 90.");
      return;
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setError("Longitude harus berupa angka antara -180 sampai 180.");
      return;
    }
    if (!Number.isFinite(parsedRadius) || parsedRadius <= 0 || parsedRadius > 500) {
      setError("Radius siaga harus antara 0.1 hingga 500 km.");
      return;
    }

    startTransition(async () => {
      const res = await setProjectLokasiAction(project.id, {
        kategori,
        jenis: jenis.trim() || null,
        provinsi: provinsi.trim(),
        kabupaten: kabupaten.trim(),
        latitude: parsedLat,
        longitude: parsedLng,
        radius_km: parsedRadius,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProject(res.data);
      setManualLat(String(parsedLat));
      setManualLng(String(parsedLng));
      setNotice("Design lokasi disimpan.");
      setStep(3);
    });
  }

  function handleCsvUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!project) return;
    clearMessages();
    const formData = new FormData(e.currentTarget);
    const fileInput = e.currentTarget.elements.namedItem("file") as HTMLInputElement | null;

    startTransition(async () => {
      const res = await uploadProjectCsvAction(project.id, formData);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCases(res.data.cases);
      setResume(res.data.resume);
      if (fileInput) fileInput.value = "";
      setNotice(
        `CSV "${res.data.upload.nama_file}" berhasil diunggah: ${res.data.upload.jumlah_titik} titik (${res.data.upload.jumlah_merah} Merah, ${res.data.upload.jumlah_hijau} Hijau).`,
      );
    });
  }

  function handleAddManualCase(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    clearMessages();
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    const jumlah = Number(manualKasus);
    if (!manualWilayah.trim()) {
      setError("Nama wilayah/kecamatan wajib diisi.");
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setError("Koordinat latitude/longitude tidak valid.");
      return;
    }
    if (!Number.isInteger(jumlah) || jumlah < 0) {
      setError("Jumlah kasus harus berupa bilangan bulat >= 0.");
      return;
    }

    startTransition(async () => {
      const res = await addProjectCaseAction(project.id, {
        wilayah: manualWilayah.trim(),
        latitude: lat,
        longitude: lng,
        jumlah_kasus: jumlah,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCases(res.data.cases);
      setResume(res.data.resume);
      setManualWilayah("");
      setNotice(`Titik "${res.data.created.wilayah}" ditambahkan.`);
    });
  }

  function handleDeleteCase(caseId: number) {
    if (!project) return;
    clearMessages();
    startTransition(async () => {
      const res = await deleteProjectCaseAction(project.id, caseId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCases(res.data.cases);
      setResume(res.data.resume);
      setNotice("Titik kasus dihapus.");
    });
  }

  function handleRunModeling() {
    if (!project) return;
    clearMessages();
    const jarak = Number(jarakModelKm);
    if (!Number.isFinite(jarak) || jarak <= 0 || jarak > 100) {
      setError("Jarak penyebaran harus antara 0.1 hingga 100 km.");
      return;
    }
    startTransition(async () => {
      const res = await processProjectAction(project.id, jarak);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCases(res.data.cases);
      setResume(res.data.resume);
      setNotice(
        `Pemodelan selesai (radius ${res.data.result.jarak_km} km): ${res.data.result.merah_hasil_penyebaran} titik terdampak penyebaran, ${res.data.result.titik_direkomendasi} titik direkomendasikan.`,
      );
    });
  }

  function goToStep4() {
    if (!project) return;
    clearMessages();
    startTransition(async () => {
      const res = await getProjectResumeAction(project.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResume(res.data);
      setStep(4);
    });
  }

  function handlePublish() {
    if (!project) return;
    clearMessages();
    startTransition(async () => {
      const res = await publishProjectAction(project.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(`/project/${project.id}`);
    });
  }

  function downloadCsvTemplate() {
    const sample = [
      "wilayah,latitude,longitude,jumlah_kasus",
      `Kecamatan Contoh A,${latitude || -6.2088},${longitude || 106.8456},18`,
      `Kecamatan Contoh B,${(Number(latitude || -6.2088) + 0.025).toFixed(4)},${(Number(longitude || 106.8456) + 0.025).toFixed(4)},5`,
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-kasus-geosurveillance.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={styles.page}>
      <Link href="/project" className={styles.backLink}>
        ← Kembali ke Manajemen Proyek
      </Link>

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>
            {project ? `Setup Proyek: ${project.nama}` : "Buat Proyek Surveilans Baru"}
          </h1>
          <p className={styles.subtitle}>
            Lengkapi 4 langkah berikut untuk memetakan wilayah dan menerbitkan data ke peta publik.
          </p>
        </div>
      </div>

      {/* Stepper */}
      <nav className={styles.stepper} aria-label="Langkah pembuatan proyek">
        {STEPS.map((s) => {
          const disabled = s.num > 1 && !project;
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              disabled={disabled || isPending}
              onClick={() => {
                clearMessages();
                if (s.num === 4 && project) {
                  goToStep4();
                } else {
                  setStep(s.num);
                }
              }}
              className={`${styles.stepBtn} ${active ? styles.stepActive : ""} ${done ? styles.stepDone : ""}`}
            >
              <span className={styles.stepNum}>{done ? "✓" : s.num}</span>
              <span>
                <span className={styles.stepLabel}>{s.label}</span>
                <span className={styles.stepHint}>{s.hint}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {error ? <div className={styles.errorBox}>{error}</div> : null}
      {notice ? <div className={styles.successBox}>{notice}</div> : null}

      {/* STEP 1: PROFIL PROYEK */}
      {step === 1 ? (
        <form onSubmit={handleStep1Submit} className={styles.card}>
          <h2 className={styles.cardTitle}>1. Profil Proyek</h2>
          <p className={styles.cardDesc}>
            Beri nama proyek pemetaan surveilans dan deskripsi singkat tujuan pemantauan.
          </p>

          <div className={styles.field}>
            <label htmlFor="nama" className={styles.label}>
              Nama Proyek <span className={styles.required}>*</span>
            </label>
            <input
              id="nama"
              type="text"
              className={styles.input}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Surveilans DBD Jakarta Selatan Q4"
              maxLength={150}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="deskripsi" className={styles.label}>
              Deskripsi (opsional)
            </label>
            <textarea
              id="deskripsi"
              className={styles.textarea}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Ringkasan cakupan wilayah, sumber data, atau catatan tim..."
            />
          </div>

          <div className={styles.actions}>
            <Link href="/project" className={styles.btnSecondary}>
              Batal
            </Link>
            <button type="submit" className={styles.btnPrimary} disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan & Lanjut ke Lokasi →"}
            </button>
          </div>
        </form>
      ) : null}

      {/* STEP 2: DESIGN LOKASI */}
      {step === 2 && project ? (
        <form onSubmit={handleStep2Submit} className={styles.card}>
          <h2 className={styles.cardTitle}>2. Design Lokasi &amp; Kategori</h2>
          <p className={styles.cardDesc}>
            Tentukan kategori (Penyakit atau Bencana), wilayah administratif, dan klik peta untuk memilih titik pusat.
          </p>

          <div className={styles.split}>
            <div>
              <div className={styles.field}>
                <span className={styles.label}>
                  Kategori Pemantauan <span className={styles.required}>*</span>
                </span>
                <div className={styles.radioRow}>
                  <label
                    className={`${styles.radioCard} ${kategori === "penyakit" ? styles.radioCardActive : ""}`}
                  >
                    <input
                      type="radio"
                      name="kategori"
                      value="penyakit"
                      checked={kategori === "penyakit"}
                      onChange={() => setKategori("penyakit")}
                    />
                    <span>Penyakit Menular</span>
                  </label>
                  <label
                    className={`${styles.radioCard} ${kategori === "bencana" ? styles.radioCardActive : ""}`}
                  >
                    <input
                      type="radio"
                      name="kategori"
                      value="bencana"
                      checked={kategori === "bencana"}
                      onChange={() => setKategori("bencana")}
                    />
                    <span>Bencana Alam</span>
                  </label>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="jenis" className={styles.label}>
                  Jenis {kategori === "penyakit" ? "Penyakit" : "Bencana"}
                </label>
                <input
                  id="jenis"
                  type="text"
                  className={styles.input}
                  value={jenis}
                  onChange={(e) => setJenis(e.target.value)}
                  placeholder={kategori === "penyakit" ? "Misal: DBD, ISPA, Malaria" : "Misal: Banjir, Tanah Longsor"}
                  maxLength={50}
                />
                <div className={styles.chips}>
                  {JENIS_SUGGESTIONS[kategori].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`${styles.chip} ${jenis.toLowerCase() === opt.toLowerCase() ? styles.chipActive : ""}`}
                      onClick={() => setJenis(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label htmlFor="provinsi" className={styles.label}>
                    Provinsi <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="provinsi"
                    type="text"
                    className={styles.input}
                    value={provinsi}
                    onChange={(e) => setProvinsi(e.target.value)}
                    placeholder="Contoh: Jawa Barat"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="kabupaten" className={styles.label}>
                    Kabupaten / Kota <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="kabupaten"
                    type="text"
                    className={styles.input}
                    value={kabupaten}
                    onChange={(e) => setKabupaten(e.target.value)}
                    placeholder="Contoh: Kota Bandung"
                    required
                  />
                </div>
              </div>

              <div className={styles.grid3}>
                <div className={styles.field}>
                  <label htmlFor="latitude" className={styles.label}>
                    Latitude <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="latitude"
                    type="number"
                    step="any"
                    className={styles.input}
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="longitude" className={styles.label}>
                    Longitude <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="longitude"
                    type="number"
                    step="any"
                    className={styles.input}
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="radius" className={styles.label}>
                    Radius (km) <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="radius"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="500"
                    className={styles.input}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <div className={styles.mapWrap}>
                <GeoMap
                  titik={[]}
                  projects={[]}
                  pickCenter={validPickCenter}
                  onMapClick={(lat, lng) => {
                    setLatitude(String(lat));
                    setLongitude(String(lng));
                  }}
                />
              </div>
              <p className={styles.mapHint}>
                Klik di mana saja pada peta Mapbox untuk menentukan titik pusat proyek dan melihat pratinjau radius siaga.
              </p>
            </div>
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.btnSecondary} onClick={() => setStep(1)}>
              ← Kembali
            </button>
            <button type="submit" className={styles.btnPrimary} disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan Lokasi & Lanjut ke Data →"}
            </button>
          </div>
        </form>
      ) : null}

      {/* STEP 3: DATA KASUS */}
      {step === 3 && project ? (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>3. Data Titik Kasus &amp; Pemodelan</h2>
          <p className={styles.cardDesc}>
            Unggah file CSV berkolom <code>wilayah, latitude, longitude, jumlah_kasus</code> atau tambahkan titik secara manual.
          </p>

          <form onSubmit={handleCsvUpload} className={styles.uploadBox}>
            <div>
              <strong style={{ fontSize: 14, color: "#0f172a" }}>Upload Dataset CSV</strong>
              <p style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                Maks 5 MB · Upload ulang akan menggantikan seluruh data titik sebelumnya.
              </p>
            </div>
            <div className={styles.btnGroup}>
              <button type="button" onClick={downloadCsvTemplate} className={styles.btnSecondary}>
                Unduh Contoh CSV
              </button>
              <input type="file" name="file" accept=".csv,text/csv" required style={{ fontSize: 13 }} />
              <button type="submit" className={styles.btnPrimary} disabled={isPending}>
                {isPending ? "Mengunggah..." : "Upload CSV"}
              </button>
            </div>
          </form>

          <form onSubmit={handleAddManualCase} style={{ marginBottom: 18 }}>
            <div className={styles.grid3}>
              <div className={styles.field}>
                <label htmlFor="m-wilayah" className={styles.label}>
                  Tambah Titik Manual (Wilayah/Kecamatan)
                </label>
                <input
                  id="m-wilayah"
                  type="text"
                  className={styles.input}
                  value={manualWilayah}
                  onChange={(e) => setManualWilayah(e.target.value)}
                  placeholder="Contoh: Kec. Coblong"
                />
              </div>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label htmlFor="m-lat" className={styles.label}>
                    Latitude
                  </label>
                  <input
                    id="m-lat"
                    type="number"
                    step="any"
                    className={styles.input}
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="m-lng" className={styles.label}>
                    Longitude
                  </label>
                  <input
                    id="m-lng"
                    type="number"
                    step="any"
                    className={styles.input}
                    value={manualLng}
                    onChange={(e) => setManualLng(e.target.value)}
                  />
                </div>
              </div>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label htmlFor="m-kasus" className={styles.label}>
                    Jumlah Kasus
                  </label>
                  <input
                    id="m-kasus"
                    type="number"
                    min="0"
                    className={styles.input}
                    value={manualKasus}
                    onChange={(e) => setManualKasus(e.target.value)}
                  />
                </div>
                <div className={styles.field} style={{ justifyContent: "flex-end" }}>
                  <button type="submit" className={styles.btnSecondary} disabled={isPending}>
                    + Tambah Titik
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Modeling bar */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "12px 14px",
              background: "#f8fafc",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ fontSize: 13, color: "#334155" }}>
              <strong>Pemodelan Penyebaran:</strong> Hitung propagasi zona merah &amp; rekomendasi otomatis untuk{" "}
              <strong>{angka(cases.length)}</strong> titik.
            </div>
            <div className={styles.btnGroup}>
              <label style={{ fontSize: 12, color: "#475569" }}>
                Radius (km):{" "}
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="100"
                  value={jarakModelKm}
                  onChange={(e) => setJarakModelKm(e.target.value)}
                  style={{
                    width: 68,
                    padding: "4px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                  }}
                />
              </label>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={isPending || cases.length === 0}
                onClick={handleRunModeling}
              >
                Jalankan Pemodelan
              </button>
            </div>
          </div>

          {cases.length > 0 ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Wilayah</th>
                    <th>Koordinat</th>
                    <th>Jumlah</th>
                    <th>Status</th>
                    <th style={{ width: 90 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => (
                    <tr key={c.id}>
                      <td>{c.wilayah}</td>
                      <td>
                        {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}
                      </td>
                      <td>{angka(c.jumlah_kasus)}</td>
                      <td>
                        <span className={c.level_status === "merah" ? styles.badgeMerah : styles.badgeHijau}>
                          {c.level_status === "merah" ? "Tinggi (Merah)" : "Rendah (Hijau)"}
                        </span>
                        {c.is_propagated ? <span className={styles.badgeProp}>Penyebaran</span> : null}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.btnSmall}
                          disabled={isPending}
                          onClick={() => handleDeleteCase(c.id)}
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ marginTop: 14, fontSize: 13, color: "#64748b" }}>
              Belum ada titik kasus. Unggah CSV atau tambah minimal 1 titik untuk dapat menerbitkan proyek.
            </p>
          )}

          <div className={styles.actions}>
            <button type="button" className={styles.btnSecondary} onClick={() => setStep(2)}>
              ← Kembali ke Lokasi
            </button>
            <button type="button" className={styles.btnPrimary} disabled={isPending} onClick={goToStep4}>
              Lanjut ke Resume &amp; Terbit →
            </button>
          </div>
        </div>
      ) : null}

      {/* STEP 4: RESUME & TERBIT */}
      {step === 4 && project ? (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>4. Resume &amp; Publikasi Proyek</h2>
          <p className={styles.cardDesc}>
            Periksa kembali kelengkapan profil, lokasi, dan dataset sebelum menerbitkan proyek ke peta publik.
          </p>

          {resume && !resume.siap_terbit ? (
            <div className={styles.warnBox}>
              <strong>Proyek belum siap diterbitkan:</strong>
              <ul style={{ margin: "6px 0 0 18px" }}>
                {resume.belum_lengkap.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className={styles.successBox}>
              Semua persyaratan lengkap. Proyek siap diterbitkan ke peta publik untuk warga.
            </div>
          )}

          <div className={styles.summaryGrid}>
            <div className={styles.summaryCard}>
              <h3>Profil &amp; Lokasi</h3>
              <div className={styles.kv}>
                <span>Nama Proyek</span>
                <span>{resume?.nama ?? project.nama}</span>
              </div>
              <div className={styles.kv}>
                <span>Kategori</span>
                <span>{resume?.lokasi.kategori ?? project.kategori ?? "-"}</span>
              </div>
              <div className={styles.kv}>
                <span>Jenis</span>
                <span>{resume?.lokasi.jenis ?? project.jenis ?? "-"}</span>
              </div>
              <div className={styles.kv}>
                <span>Wilayah</span>
                <span>
                  {[resume?.lokasi.kabupaten ?? project.kabupaten, resume?.lokasi.provinsi ?? project.provinsi]
                    .filter(Boolean)
                    .join(", ") || "-"}
                </span>
              </div>
              <div className={styles.kv}>
                <span>Radius Siaga</span>
                <span>
                  {resume?.lokasi.radius_km ?? project.radius_km ?? "-"} km
                </span>
              </div>
            </div>

            <div className={styles.summaryCard}>
              <h3>Ringkasan Data Kasus</h3>
              <div className={styles.kv}>
                <span>Sumber File</span>
                <span>{resume?.file.nama_file ?? "Input Manual"}</span>
              </div>
              <div className={styles.kv}>
                <span>Jumlah Titik</span>
                <span>{angka(resume?.file.jumlah_titik ?? cases.length)} titik</span>
              </div>
              <div className={styles.kv}>
                <span>Total Kasus</span>
                <span>{angka(resume?.file.total_kasus ?? 0)}</span>
              </div>
              <div className={styles.kv}>
                <span>Waspada Tinggi (Merah)</span>
                <span style={{ color: "#bb0112" }}>{angka(resume?.file.jumlah_merah ?? 0)} titik</span>
              </div>
              <div className={styles.kv}>
                <span>Terkendali (Hijau)</span>
                <span style={{ color: "#15803d" }}>{angka(resume?.file.jumlah_hijau ?? 0)} titik</span>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.btnSecondary} onClick={() => setStep(3)}>
              ← Kembali ke Data
            </button>
            <div className={styles.btnGroup}>
              <Link href={`/project/${project.id}`} className={styles.btnSecondary}>
                Simpan sebagai Draft
              </Link>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={isPending || Boolean(resume && !resume.siap_terbit)}
                onClick={handlePublish}
              >
                {isPending ? "Menerbitkan..." : "Terbitkan ke Peta Publik"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
