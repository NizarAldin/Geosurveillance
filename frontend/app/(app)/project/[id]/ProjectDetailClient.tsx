"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import GeoMap from "../../../_components/GeoMap";
import { query as queryString } from "../../../lib/api/http";
import { angka, waktuRelatif } from "../../../lib/format";
import type {
  Kategori,
  PetaProject,
  PetaTitik,
  ProjectCase,
  ProjectResponse,
  ProjectResume,
  ProsesPemodelanResult,
  RekomendasiOwner,
} from "../../../lib/types";
import {
  addProjectCaseAction,
  deleteProjectAction,
  deleteProjectCaseAction,
  getCaseRekomendasiAction,
  processProjectAction,
  publishProjectAction,
  recalculateCaseStatusAction,
  resetCaseRekomendasiAction,
  saveCaseRekomendasiAction,
  setCaseTerkendaliAction,
  setProjectLokasiAction,
  unpublishProjectAction,
  updateProjectAction,
  uploadProjectCsvAction,
} from "../actions";
import styles from "../new/wizard.module.css";

const JENIS_SUGGESTIONS: Record<Kategori, string[]> = {
  penyakit: ["DBD", "ISPA", "Malaria", "Campak", "Diare", "TBC"],
  bencana: ["Banjir", "Tanah Longsor", "Gempa Bumi", "Karhutla", "Angin Puting Beliung"],
};

type Tab = "data" | "profil" | "pemodelan";

type Props = {
  initialProject: ProjectResponse;
  initialResume: ProjectResume;
  initialCases: ProjectCase[];
};

export default function ProjectDetailClient({
  initialProject,
  initialResume,
  initialCases,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [project, setProject] = useState<ProjectResponse>(initialProject);
  const [resume, setResume] = useState<ProjectResume>(initialResume);
  const [cases, setCases] = useState<ProjectCase[]>(initialCases);
  const [tab, setTab] = useState<Tab>("data");
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Profil & Lokasi form state
  const [nama, setNama] = useState(initialProject.nama);
  const [deskripsi, setDeskripsi] = useState(initialProject.deskripsi ?? "");
  const [kategori, setKategori] = useState<Kategori>(initialProject.kategori ?? "penyakit");
  const [jenis, setJenis] = useState(initialProject.jenis ?? "");
  const [provinsi, setProvinsi] = useState(initialProject.provinsi ?? "");
  const [kabupaten, setKabupaten] = useState(initialProject.kabupaten ?? "");
  const [latitude, setLatitude] = useState(
    initialProject.latitude != null ? String(initialProject.latitude) : "-6.2088",
  );
  const [longitude, setLongitude] = useState(
    initialProject.longitude != null ? String(initialProject.longitude) : "106.8456",
  );
  const [radiusKm, setRadiusKm] = useState(
    initialProject.radius_km != null ? String(initialProject.radius_km) : "15",
  );

  // Manual case & modeling state
  const [manualWilayah, setManualWilayah] = useState("");
  const [manualLat, setManualLat] = useState(
    initialProject.latitude != null ? String(initialProject.latitude) : "-6.2088",
  );
  const [manualLng, setManualLng] = useState(
    initialProject.longitude != null ? String(initialProject.longitude) : "106.8456",
  );
  const [manualKasus, setManualKasus] = useState("10");
  const [plotMode, setPlotMode] = useState(false);
  const [ambangMerah, setAmbangMerah] = useState("200");
  const [ambangHijau, setAmbangHijau] = useState("50");
  const [jarakModelKm, setJarakModelKm] = useState("5");
  const [lastModelResult, setLastModelResult] = useState<ProsesPemodelanResult | null>(null);

  // Rekomendasi Tindakan editor state
  const [activeRec, setActiveRec] = useState<RekomendasiOwner | null>(null);
  const [recPeringatan, setRecPeringatan] = useState("");
  const [recTindakanText, setRecTindakanText] = useState("");

  const mapTitik: PetaTitik[] = useMemo(
    () =>
      cases.map((c) => ({
        id: c.id,
        project_id: project.id,
        wilayah: c.wilayah,
        latitude: c.latitude,
        longitude: c.longitude,
        jumlah_kasus: c.jumlah_kasus,
        tingkat: c.level_status === "merah" ? "tinggi" : c.level_status === "kuning" ? "sedang" : "rendah",
        hasil_penyebaran: Boolean(c.is_propagated),
        is_terkendali: Boolean(c.is_terkendali),
        kategori: project.kategori ?? "penyakit",
        jenis: project.jenis,
        kabupaten_kota: project.kabupaten,
        provinsi: project.provinsi,
      })),
    [cases, project],
  );

  const mapProjects: PetaProject[] = useMemo(
    () => [
      {
        id: project.id,
        nama: project.nama,
        kategori: project.kategori,
        jenis: project.jenis,
        provinsi: project.provinsi,
        kabupaten: project.kabupaten,
        pusat_latitude: project.latitude,
        pusat_longitude: project.longitude,
        radius_km: project.radius_km,
      },
    ],
    [project],
  );

  function clearMessages() {
    setError(null);
    setNotice(null);
  }

  function handleSaveProfil(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    if (!nama.trim()) {
      setError("Nama proyek wajib diisi.");
      return;
    }
    startTransition(async () => {
      const res = await updateProjectAction(project.id, {
        nama: nama.trim(),
        deskripsi: deskripsi.trim() || null,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProject(res.data);
      setNotice("Profil proyek diperbarui.");
    });
  }

  function handleSaveLokasi(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    const lat = Number(latitude);
    const lng = Number(longitude);
    const rad = Number(radiusKm);
    if (!provinsi.trim() || !kabupaten.trim()) {
      setError("Provinsi dan Kabupaten/Kota wajib diisi.");
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(rad) || rad <= 0) {
      setError("Koordinat dan radius tidak valid.");
      return;
    }
    startTransition(async () => {
      const res = await setProjectLokasiAction(project.id, {
        kategori,
        jenis: jenis.trim() || null,
        provinsi: provinsi.trim(),
        kabupaten: kabupaten.trim(),
        latitude: lat,
        longitude: lng,
        radius_km: rad,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProject(res.data);
      setNotice("Lokasi & kategori proyek diperbarui.");
    });
  }

  function handleCsvUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
        `CSV "${res.data.upload.nama_file}" diunggah: ${res.data.upload.jumlah_titik} titik (${res.data.upload.jumlah_merah} Merah, ${res.data.upload.jumlah_hijau} Hijau).`,
      );
    });
  }

  function handleAddManualCase(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    const jumlah = Number(manualKasus);
    if (!manualWilayah.trim()) {
      setError("Nama wilayah wajib diisi.");
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isInteger(jumlah) || jumlah < 0) {
      setError("Koordinat atau jumlah kasus tidak valid.");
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
    clearMessages();
    startTransition(async () => {
      const res = await deleteProjectCaseAction(project.id, caseId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCases(res.data.cases);
      setResume(res.data.resume);
      if (selectedCaseId === caseId) setSelectedCaseId(null);
      setNotice("Titik kasus dihapus.");
    });
  }

  function handleToggleTerkendali(c: ProjectCase) {
    clearMessages();
    const nextValue = !c.is_terkendali;
    startTransition(async () => {
      const res = await setCaseTerkendaliAction(project.id, c.id, nextValue);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCases(res.data.cases);
      setResume(res.data.resume);
      setNotice(
        nextValue
          ? `Titik ${c.wilayah} ditandai sebagai Terkendali.`
          : `Status Terkendali pada titik ${c.wilayah} dibatalkan.`,
      );
    });
  }

  function handleRunModeling() {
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
      setLastModelResult(res.data.result);
      setNotice(
        `Pemodelan selesai (${res.data.result.jarak_km} km): ${res.data.result.merah_hasil_penyebaran} titik penyebaran, ${res.data.result.titik_direkomendasi} titik direkomendasikan.`,
      );
    });
  }

  function handleRecalculateStatus() {
    clearMessages();
    const ambangM = Number(ambangMerah);
    const ambangH = Number(ambangHijau);
    if (!Number.isInteger(ambangM) || ambangM < 1 || !Number.isInteger(ambangH) || ambangH < 0 || ambangH > ambangM) {
      setError("Ambang kuning (<) tidak boleh melebihi ambang merah (>).");
      return;
    }
    startTransition(async () => {
      const res = await recalculateCaseStatusAction(project.id, ambangM, ambangH);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCases(res.data.cases);
      setResume(res.data.resume);
      setNotice(
        `Status warna dihitung ulang (> ${res.data.result.ambang_merah} Merah, < ${res.data.result.ambang_hijau} Kuning): ${res.data.result.jumlah_merah} Merah, ${res.data.result.jumlah_kuning} Oranye, ${res.data.result.jumlah_hijau} Kuning.`,
      );
    });
  }

  function openRekomendasi(caseId: number) {
    clearMessages();
    setSelectedCaseId(caseId);
    startTransition(async () => {
      const res = await getCaseRekomendasiAction(project.id, caseId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setActiveRec(res.data);
      setRecPeringatan(res.data.peringatan ?? "");
      setRecTindakanText(res.data.tindakan.join("\n"));
    });
  }

  function handleSaveRekomendasi(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRec) return;
    clearMessages();
    const tindakan = recTindakanText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    startTransition(async () => {
      const res = await saveCaseRekomendasiAction(project.id, activeRec.case_id, {
        peringatan: recPeringatan.trim() || null,
        tindakan,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setActiveRec(res.data);
      setRecPeringatan(res.data.peringatan ?? "");
      setRecTindakanText(res.data.tindakan.join("\n"));
      setNotice(`Rekomendasi manual untuk "${res.data.wilayah}" disimpan.`);
    });
  }

  function handleResetRekomendasi() {
    if (!activeRec) return;
    clearMessages();
    startTransition(async () => {
      const res = await resetCaseRekomendasiAction(project.id, activeRec.case_id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setActiveRec(res.data);
      setRecPeringatan(res.data.peringatan ?? "");
      setRecTindakanText(res.data.tindakan.join("\n"));
      setNotice(`Rekomendasi untuk "${res.data.wilayah}" dikembalikan ke mode otomatis.`);
    });
  }

  function handleTogglePublish() {
    clearMessages();
    startTransition(async () => {
      const res =
        project.status === "terbit"
          ? await unpublishProjectAction(project.id)
          : await publishProjectAction(project.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProject(res.data);
      setNotice(
        res.data.status === "terbit"
          ? "Proyek diterbitkan ke peta publik."
          : "Proyek dikembalikan ke status Draft.",
      );
    });
  }

  function handleDeleteProject() {
    clearMessages();
    startTransition(async () => {
      const res = await deleteProjectAction(project.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/project");
    });
  }

  const parsedLat = Number(latitude);
  const parsedLng = Number(longitude);
  const parsedRad = Number(radiusKm);
  const parsedManualLat = Number(manualLat);
  const parsedManualLng = Number(manualLng);
  const pickCenter =
    tab === "profil" && Number.isFinite(parsedLat) && Number.isFinite(parsedLng)
      ? {
          lat: parsedLat,
          lng: parsedLng,
          radiusKm: Number.isFinite(parsedRad) && parsedRad > 0 ? parsedRad : null,
        }
      : tab === "data" && plotMode && Number.isFinite(parsedManualLat) && Number.isFinite(parsedManualLng)
        ? {
            lat: parsedManualLat,
            lng: parsedManualLng,
            radiusKm: null,
          }
        : null;

  return (
    <div className={styles.page}>
      <Link href="/project" className={styles.backLink}>
        ← Kembali ke Manajemen Proyek
      </Link>

      <div className={styles.header}>
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <h1 className={styles.title}>{project.nama}</h1>
            <span className={project.status === "terbit" ? styles.badgeHijau : styles.badgeProp}>
              {project.status === "terbit" ? "Terbit" : "Draft"}
            </span>
          </div>
          <p className={styles.subtitle}>
            {[
              project.kategori === "bencana" ? "Bencana Alam" : project.kategori === "penyakit" ? "Penyakit Menular" : null,
              project.jenis,
              [project.kabupaten, project.provinsi].filter(Boolean).join(", "),
              `Update ${waktuRelatif(project.data_diperbarui_pada ?? project.created_at)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <div className={styles.btnGroup}>
          {project.status === "terbit" ? (
            <Link
              href={`/peta${queryString({
                kategori: project.kategori ?? "penyakit",
                provinsi: project.provinsi,
                kabupaten: project.kabupaten,
              })}`}
              className={styles.btnSecondary}
            >
              Lihat di Peta Publik →
            </Link>
          ) : (
            <Link href={`/project/new?draft=${project.id}`} className={styles.btnSecondary}>
              Buka di Wizard
            </Link>
          )}
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={isPending || (project.status === "draft" && !resume.siap_terbit)}
            onClick={handleTogglePublish}
          >
            {project.status === "terbit" ? "Kembalikan ke Draft" : "Terbitkan Proyek"}
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              className={styles.btnDanger}
              disabled={isPending}
              onClick={() => setConfirmDelete(true)}
            >
              Hapus
            </button>
          ) : (
            <div className={styles.btnGroup}>
              <button type="button" className={styles.btnDanger} disabled={isPending} onClick={handleDeleteProject}>
                Ya, Hapus Permanen
              </button>
              <button type="button" className={styles.btnSmall} onClick={() => setConfirmDelete(false)}>
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      {error ? <div className={styles.errorBox}>{error}</div> : null}
      {notice ? <div className={styles.successBox}>{notice}</div> : null}

      {project.status === "draft" && !resume.siap_terbit ? (
        <div className={styles.warnBox}>
          <strong>Belum siap diterbitkan:</strong> {resume.belum_lengkap.join(" · ")}
        </div>
      ) : null}

      {/* Map preview */}
      <div className={styles.card} style={{ marginBottom: 20, padding: 16 }}>
        <div className={styles.mapWrap} style={{ height: 340 }}>
          <GeoMap
            titik={mapTitik}
            projects={mapProjects}
            selectedId={selectedCaseId}
            onSelect={(id) => {
              setSelectedCaseId(id);
              if (tab === "data") openRekomendasi(id);
            }}
            pickCenter={pickCenter}
            onMapClick={
              tab === "profil"
                ? (lat, lng) => {
                    setLatitude(String(lat));
                    setLongitude(String(lng));
                  }
                : tab === "data" && plotMode
                  ? (lat, lng) => {
                      setManualLat(String(lat));
                      setManualLng(String(lng));
                    }
                  : undefined
            }
          />
        </div>
        <p className={styles.mapHint}>
          {tab === "profil"
            ? "Mode edit lokasi aktif: klik peta untuk memindahkan titik pusat proyek."
            : tab === "data" && plotMode
              ? "Mode Plotting Map aktif: klik peta untuk mengisi koordinat titik kasus baru."
              : `${angka(cases.length)} titik kasus · ${angka(resume.file.total_kasus)} total kasus · ${angka(resume.file.jumlah_merah)} Waspada Tinggi. Klik titik di peta untuk melihat/mengubah rekomendasi.`}
        </p>
      </div>

      {/* Tabs */}
      <div className={styles.btnGroup} style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={tab === "data" ? styles.btnPrimary : styles.btnSecondary}
          onClick={() => setTab("data")}
        >
          Data Titik Kasus ({angka(cases.length)})
        </button>
        <button
          type="button"
          className={tab === "profil" ? styles.btnPrimary : styles.btnSecondary}
          onClick={() => setTab("profil")}
        >
          Edit Profil &amp; Lokasi
        </button>
        <button
          type="button"
          className={tab === "pemodelan" ? styles.btnPrimary : styles.btnSecondary}
          onClick={() => setTab("pemodelan")}
        >
          Pemodelan &amp; Resume
        </button>
      </div>

      {/* TAB: DATA KASUS */}
      {tab === "data" ? (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Kelola Titik Kasus</h2>
          <p className={styles.cardDesc}>
            Upload file CSV baru untuk mengganti dataset, atau tambah/hapus titik secara manual.
          </p>

          <form onSubmit={handleCsvUpload} className={styles.uploadBox}>
            <div>
              <strong style={{ fontSize: 14 }}>Upload CSV (kolom: wilayah, latitude, longitude, jumlah_kasus)</strong>
              <p style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                File aktif: {project.nama_file ?? "Input manual"}
              </p>
            </div>
            <div className={styles.btnGroup}>
              <input type="file" name="file" accept=".csv,text/csv" required style={{ fontSize: 13 }} />
              <button type="submit" className={styles.btnPrimary} disabled={isPending}>
                {isPending ? "Mengunggah..." : "Upload CSV"}
              </button>
            </div>
          </form>

          <form onSubmit={handleAddManualCase} style={{ marginBottom: 18 }}>
            <div className={styles.grid3}>
              <div className={styles.field}>
                <label htmlFor="d-wilayah" className={styles.label}>
                  Wilayah / Kecamatan
                </label>
                <input
                  id="d-wilayah"
                  type="text"
                  className={styles.input}
                  value={manualWilayah}
                  onChange={(e) => setManualWilayah(e.target.value)}
                  placeholder="Contoh: Kec. Sukajadi"
                />
              </div>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label htmlFor="d-lat" className={styles.label}>
                    Latitude
                  </label>
                  <input
                    id="d-lat"
                    type="number"
                    step="any"
                    className={styles.input}
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="d-lng" className={styles.label}>
                    Longitude
                  </label>
                  <input
                    id="d-lng"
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
                  <label htmlFor="d-kasus" className={styles.label}>
                    Jumlah Kasus
                  </label>
                  <input
                    id="d-kasus"
                    type="number"
                    min="0"
                    className={styles.input}
                    value={manualKasus}
                    onChange={(e) => setManualKasus(e.target.value)}
                  />
                </div>
                <div className={styles.field} style={{ justifyContent: "flex-end" }}>
                  <div className={styles.btnGroup}>
                    <button
                      type="button"
                      className={plotMode ? styles.btnPrimary : styles.btnSecondary}
                      onClick={() => setPlotMode((v) => !v)}
                    >
                      {plotMode ? "Plotting Peta: Aktif" : "Plot di Peta"}
                    </button>
                    <button type="submit" className={styles.btnSecondary} disabled={isPending}>
                      + Tambah Titik
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>

          {/* Hitung Status Warna per Titik bar */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "12px 14px",
              borderRadius: 10,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              marginBottom: 14,
            }}
          >
            <div>
              <strong style={{ fontSize: 13 }}>Hitung Status Warna per Titik</strong>
              <p style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                Tentukan ambang batas jumlah kasus untuk status Merah (Waspada Tinggi), Oranye (Sedang), dan Kuning (Rendah).
              </p>
            </div>
            <div className={styles.btnGroup}>
              <label style={{ fontSize: 12, color: "#475569" }}>
                Kuning (&lt;):{" "}
                <input
                  type="number"
                  min="0"
                  value={ambangHijau}
                  onChange={(e) => setAmbangHijau(e.target.value)}
                  style={{
                    width: 64,
                    padding: "5px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                  }}
                />
              </label>
              <label style={{ fontSize: 12, color: "#475569" }}>
                Merah (&gt;):{" "}
                <input
                  type="number"
                  min="1"
                  value={ambangMerah}
                  onChange={(e) => setAmbangMerah(e.target.value)}
                  style={{
                    width: 72,
                    padding: "5px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                  }}
                />
              </label>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={isPending || cases.length === 0}
                onClick={handleRecalculateStatus}
              >
                Hitung Status Warna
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
                    <th style={{ width: 280 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCaseId(c.id)}
                      style={{
                        background: selectedCaseId === c.id ? "#f0fdf4" : undefined,
                        cursor: "pointer",
                      }}
                    >
                      <td>{c.wilayah}</td>
                      <td>
                        {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}
                      </td>
                      <td>{angka(c.jumlah_kasus)}</td>
                      <td>
                        <span
                          className={
                            c.level_status === "merah"
                              ? styles.badgeMerah
                              : c.level_status === "kuning"
                                ? styles.badgeOranye
                                : styles.badgeKuning
                          }
                        >
                          {c.level_status === "merah"
                            ? "Tinggi (Merah)"
                            : c.level_status === "kuning"
                              ? "Sedang (Oranye)"
                              : "Rendah (Kuning)"}
                        </span>
                        {c.is_propagated ? <span className={styles.badgeProp}>Penyebaran</span> : null}
                        {c.is_terkendali ? (
                          <span className={styles.badgeHijau} style={{ marginLeft: 6 }}>
                            Terkendali
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <div className={styles.btnGroup}>
                          {c.jumlah_kasus < 50 ? (
                            <button
                              type="button"
                              className={styles.btnSmall}
                              disabled={isPending}
                              style={
                                c.is_terkendali
                                  ? { background: "#dcfce7", borderColor: "#15803d", color: "#15803d" }
                                  : undefined
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleTerkendali(c);
                              }}
                            >
                              {c.is_terkendali ? "✓ Terkendali" : "Tandai Terkendali"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className={styles.btnSmall}
                            disabled={isPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              openRekomendasi(c.id);
                            }}
                          >
                            Rekomendasi
                          </button>
                          <button
                            type="button"
                            className={styles.btnSmall}
                            disabled={isPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCase(c.id);
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ fontSize: 13, color: "#64748b" }}>Belum ada titik kasus.</p>
          )}

          {/* Rekomendasi Tindakan Editor */}
          {activeRec ? (
            <form
              onSubmit={handleSaveRekomendasi}
              style={{
                marginTop: 20,
                padding: 18,
                borderRadius: 12,
                border: "1px solid #bbf7d0",
                background: "#f0fdf4",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div>
                  <strong style={{ fontSize: 15, color: "#0f172a" }}>
                    Rekomendasi Tindakan: {activeRec.wilayah}
                  </strong>
                  <span className={styles.badgeProp} style={{ marginLeft: 8 }}>
                    Sumber: {activeRec.sumber}
                  </span>
                </div>
                <button type="button" className={styles.btnSmall} onClick={() => setActiveRec(null)}>
                  Tutup
                </button>
              </div>
              <div className={styles.field}>
                <label htmlFor="rec-peringatan" className={styles.label}>
                  Peringatan Utama
                </label>
                <input
                  id="rec-peringatan"
                  type="text"
                  className={styles.input}
                  value={recPeringatan}
                  onChange={(e) => setRecPeringatan(e.target.value)}
                  placeholder="Contoh: Waspada peningkatan kasus di wilayah ini..."
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="rec-tindakan" className={styles.label}>
                  Daftar Tindakan (satu tindakan per baris)
                </label>
                <textarea
                  id="rec-tindakan"
                  className={styles.textarea}
                  value={recTindakanText}
                  onChange={(e) => setRecTindakanText(e.target.value)}
                  placeholder="Lakukan PSN 3M Plus&#10;Fogging fokus pada radius 100m"
                />
              </div>
              <div className={styles.btnGroup}>
                <button type="submit" className={styles.btnPrimary} disabled={isPending}>
                  Simpan Rekomendasi Manual
                </button>
                {activeRec.sumber === "manual" ? (
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    disabled={isPending}
                    onClick={handleResetRekomendasi}
                  >
                    Kembalikan ke Otomatis
                  </button>
                ) : null}
              </div>
            </form>
          ) : null}
        </div>
      ) : null}

      {/* TAB: PROFIL & LOKASI */}
      {tab === "profil" ? (
        <div className={styles.split}>
          <form onSubmit={handleSaveProfil} className={styles.card}>
            <h2 className={styles.cardTitle}>Profil Proyek</h2>
            <p className={styles.cardDesc}>Perbarui nama dan deskripsi proyek.</p>
            <div className={styles.field}>
              <label htmlFor="p-nama" className={styles.label}>
                Nama Proyek
              </label>
              <input
                id="p-nama"
                type="text"
                className={styles.input}
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="p-desk" className={styles.label}>
                Deskripsi
              </label>
              <textarea
                id="p-desk"
                className={styles.textarea}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
              />
            </div>
            <button type="submit" className={styles.btnPrimary} disabled={isPending}>
              Simpan Profil
            </button>
          </form>

          <form onSubmit={handleSaveLokasi} className={styles.card}>
            <h2 className={styles.cardTitle}>Design Lokasi &amp; Kategori</h2>
            <p className={styles.cardDesc}>Klik peta di atas untuk mengubah titik pusat.</p>

            <div className={styles.field}>
              <div className={styles.radioRow}>
                <label className={`${styles.radioCard} ${kategori === "penyakit" ? styles.radioCardActive : ""}`}>
                  <input
                    type="radio"
                    name="kategori"
                    checked={kategori === "penyakit"}
                    onChange={() => setKategori("penyakit")}
                  />
                  <span>Penyakit</span>
                </label>
                <label className={`${styles.radioCard} ${kategori === "bencana" ? styles.radioCardActive : ""}`}>
                  <input
                    type="radio"
                    name="kategori"
                    checked={kategori === "bencana"}
                    onChange={() => setKategori("bencana")}
                  />
                  <span>Bencana</span>
                </label>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="p-jenis" className={styles.label}>
                Jenis
              </label>
              <input
                id="p-jenis"
                type="text"
                className={styles.input}
                value={jenis}
                onChange={(e) => setJenis(e.target.value)}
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
                <label htmlFor="p-prov" className={styles.label}>
                  Provinsi
                </label>
                <input
                  id="p-prov"
                  type="text"
                  className={styles.input}
                  value={provinsi}
                  onChange={(e) => setProvinsi(e.target.value)}
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="p-kab" className={styles.label}>
                  Kabupaten / Kota
                </label>
                <input
                  id="p-kab"
                  type="text"
                  className={styles.input}
                  value={kabupaten}
                  onChange={(e) => setKabupaten(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className={styles.grid3}>
              <div className={styles.field}>
                <label htmlFor="p-lat" className={styles.label}>
                  Latitude
                </label>
                <input
                  id="p-lat"
                  type="number"
                  step="any"
                  className={styles.input}
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="p-lng" className={styles.label}>
                  Longitude
                </label>
                <input
                  id="p-lng"
                  type="number"
                  step="any"
                  className={styles.input}
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="p-rad" className={styles.label}>
                  Radius (km)
                </label>
                <input
                  id="p-rad"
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

            <button type="submit" className={styles.btnPrimary} disabled={isPending}>
              Simpan Lokasi
            </button>
          </form>
        </div>
      ) : null}

      {/* TAB: PEMODELAN & RESUME */}
      {tab === "pemodelan" ? (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Pemodelan Penyebaran &amp; Resume</h2>
          <p className={styles.cardDesc}>
            Jalankan pemodelan untuk menyebarkan status waspada merah ke titik sekitar dan menghasilkan rekomendasi publik.
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: 16,
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              marginBottom: 18,
            }}
          >
            <div>
              <strong style={{ fontSize: 14 }}>Radius Penyebaran (km)</strong>
              <p style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                Titik hijau dalam radius ini dari titik merah akan ikut ditandai berstatus merah (penyebaran).
              </p>
            </div>
            <div className={styles.btnGroup}>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="100"
                value={jarakModelKm}
                onChange={(e) => setJarakModelKm(e.target.value)}
                className={styles.input}
                style={{ width: 90 }}
              />
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={isPending || cases.length === 0}
                onClick={handleRunModeling}
              >
                Jalankan Pemodelan
              </button>
            </div>
          </div>

          <div className={styles.summaryGrid}>
            <div className={styles.summaryCard}>
              <h3>Statistik Titik</h3>
              <div className={styles.kv}>
                <span>Jumlah Titik</span>
                <span>{angka(resume.file.jumlah_titik)}</span>
              </div>
              <div className={styles.kv}>
                <span>Total Kasus</span>
                <span>{angka(resume.file.total_kasus)}</span>
              </div>
              <div className={styles.kv}>
                <span>Waspada Tinggi (Merah)</span>
                <span style={{ color: "#bb0112" }}>{angka(resume.file.jumlah_merah)}</span>
              </div>
              <div className={styles.kv}>
                <span>Terkendali (Kuning)</span>
                <span style={{ color: "#ca8a04" }}>{angka(resume.file.jumlah_hijau)}</span>
              </div>
            </div>

            <div className={styles.summaryCard}>
              <h3>{lastModelResult ? `Hasil Pemodelan (${lastModelResult.jarak_km} km)` : "Status Kesiapan Terbit"}</h3>
              {lastModelResult ? (
                <>
                  <div className={styles.kv}>
                    <span>Merah Asli</span>
                    <span style={{ color: "#bb0112" }}>{angka(lastModelResult.merah_asli)}</span>
                  </div>
                  <div className={styles.kv}>
                    <span>Merah Hasil Penyebaran</span>
                    <span style={{ color: "#f97316" }}>{angka(lastModelResult.merah_hasil_penyebaran)}</span>
                  </div>
                  <div className={styles.kv}>
                    <span>Titik Kuning</span>
                    <span style={{ color: "#ca8a04" }}>{angka(lastModelResult.hijau)}</span>
                  </div>
                  <div className={styles.kv}>
                    <span>Direkomendasi Otomatis</span>
                    <span>{angka(lastModelResult.titik_direkomendasi)} titik</span>
                  </div>
                  <div className={styles.kv}>
                    <span>Dilewati (Manual)</span>
                    <span>{angka(lastModelResult.dilewati_manual)} titik</span>
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.kv}>
                    <span>Status</span>
                    <span>{project.status === "terbit" ? "Sudah Terbit" : "Draft"}</span>
                  </div>
                  <div className={styles.kv}>
                    <span>Siap Terbit</span>
                    <span>{resume.siap_terbit ? "Ya" : "Belum"}</span>
                  </div>
                  <div className={styles.kv}>
                    <span>Ambang Merah</span>
                    <span>&ge; {angka(resume.file.ambang_merah)} kasus</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
