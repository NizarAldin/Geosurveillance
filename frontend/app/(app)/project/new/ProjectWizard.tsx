"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import GeoMap, { type GeoMapHandle } from "../../../_components/GeoMap";
import { angka } from "../../../lib/format";
import { INDONESIA_PROVINCES } from "../../../lib/indonesia-regions";
import type { Kategori, ProjectCase, ProjectResponse, ProjectResume } from "../../../lib/types";
import {
  createProjectAction,
  getProjectResumeAction,
  publishProjectAction,
  setProjectLokasiAction,
  updateProjectAction,
  uploadProjectCsvAction,
} from "../actions";
import styles from "./wizard.module.css";

type Props = {
  initialProject?: ProjectResponse | null;
  initialCases?: ProjectCase[];
  initialResume?: ProjectResume | null;
};

function initialStepFor(p?: ProjectResponse | null, casesCount = 0): number {
  if (!p) return 1;
  if (!p.provinsi || p.latitude == null || p.longitude == null) return 2;
  if (casesCount === 0) return 3;
  return 4;
}

function SearchableSelect({
  id,
  label,
  placeholder,
  value,
  options,
  onSelect,
  disabled = false,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  options: string[];
  onSelect: (val: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q === value.toLowerCase()) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, query, value]);

  return (
    <div ref={wrapRef} className={styles.comboWrap}>
      <label htmlFor={id} className={styles.filterBarDarkLabel}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        className={styles.greenInput}
        value={query}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {open && !disabled ? (
        <div className={styles.comboMenu} role="listbox">
          {filtered.length === 0 ? (
            <div className={styles.comboEmpty}>Tidak ditemukan</div>
          ) : (
            filtered.map((opt) => (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={opt === value}
                className={`${styles.comboItem} ${opt === value ? styles.comboItemActive : ""}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(opt);
                  setQuery(opt);
                  setOpen(false);
                }}
              >
                {opt}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function ProjectWizard({
  initialProject = null,
  initialCases = [],
  initialResume = null,
}: Props) {
  const router = useRouter();
  const mapRef = useRef<GeoMapHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  const [project, setProject] = useState<ProjectResponse | null>(initialProject);
  const [cases, setCases] = useState<ProjectCase[]>(initialCases);
  const [resume, setResume] = useState<ProjectResume | null>(initialResume);
  const [step, setStep] = useState<number>(() => initialStepFor(initialProject, initialCases.length));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Step 1 state
  const [nama, setNama] = useState(initialProject?.nama ?? "");
  const [deskripsi, setDeskripsi] = useState(initialProject?.deskripsi ?? "");

  // Step 2 state
  const [kategori, setKategori] = useState<Kategori | "">(initialProject?.kategori ?? "");
  const [provinsi, setProvinsi] = useState(initialProject?.provinsi ?? "");
  const [kabupaten, setKabupaten] = useState(initialProject?.kabupaten ?? "");
  const [latitude, setLatitude] = useState<number>(initialProject?.latitude ?? -6.2088);
  const [longitude, setLongitude] = useState<number>(initialProject?.longitude ?? 106.8456);

  const provinceNames = useMemo(() => INDONESIA_PROVINCES.map((p) => p.name), []);
  const selectedProvinceObj = useMemo(
    () => INDONESIA_PROVINCES.find((p) => p.name === provinsi) ?? null,
    [provinsi],
  );
  const cityOptions = useMemo(() => selectedProvinceObj?.cities ?? [], [selectedProvinceObj]);

  function clearMessages() {
    setError(null);
    setNotice(null);
  }

  function handleSelectProvince(nextProv: string) {
    setProvinsi(nextProv);
    setKabupaten("");
    const found = INDONESIA_PROVINCES.find((p) => p.name === nextProv);
    if (found) {
      setLatitude(found.lat);
      setLongitude(found.lng);
      mapRef.current?.flyTo(found.lat, found.lng, 8);
    }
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
      setStep(2);
    });
  }

  function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    clearMessages();

    if (!kategori) {
      setError("Pilih Kategori terlebih dahulu.");
      return;
    }
    if (!provinsi.trim() || !kabupaten.trim()) {
      setError("Pilih Provinsi dan Kota / Kabupaten terlebih dahulu.");
      return;
    }

    startTransition(async () => {
      const res = await setProjectLokasiAction(project.id, {
        kategori,
        jenis: null,
        provinsi: provinsi.trim(),
        kabupaten: kabupaten.trim(),
        latitude,
        longitude,
        radius_km: 15,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProject(res.data);
      setStep(3);
    });
  }

  function uploadSpatialFile(file: File) {
    if (!project) return;
    clearMessages();
    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      const res = await uploadProjectCsvAction(project.id, formData);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProject(res.data.project);
      setCases(res.data.cases);
      setResume(res.data.resume);
      if (res.data.project.provinsi) setProvinsi(res.data.project.provinsi);
      if (res.data.project.kabupaten) setKabupaten(res.data.project.kabupaten);
      if (res.data.project.latitude != null) setLatitude(res.data.project.latitude);
      if (res.data.project.longitude != null) setLongitude(res.data.project.longitude);
      setNotice(
        `Berkas "${res.data.upload.nama_file}" berhasil divalidasi (${angka(res.data.upload.jumlah_titik)} titik data).`,
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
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
      router.push("/dashboard");
    });
  }

  useEffect(() => {
    const emitState = () => {
      window.dispatchEvent(
        new CustomEvent("geosurv:wizard-state", {
          detail: { step, hasProject: Boolean(project), isPending },
        }),
      );
    };
    emitState();

    const onGoto = (e: Event) => {
      const targetStep = (e as CustomEvent<{ step: number }>).detail?.step;
      if (!targetStep || isPending) return;
      if (targetStep > 1 && !project) return;
      clearMessages();
      if (targetStep === 4 && project) {
        goToStep4();
      } else {
        setStep(targetStep);
      }
    };

    window.addEventListener("geosurv:wizard-sync", emitState);
    window.addEventListener("geosurv:wizard-goto", onGoto);
    return () => {
      window.removeEventListener("geosurv:wizard-sync", emitState);
      window.removeEventListener("geosurv:wizard-goto", onGoto);
    };
  });

  return (
    <div className={styles.page}>
      {error ? <div className={styles.errorBox}>{error}</div> : null}
      {notice ? <div className={styles.successBox}>{notice}</div> : null}

      {/* STEP 1: PROFIL PROYEK (14545:12781) */}
      {step === 1 ? (
        <form onSubmit={handleStep1Submit} className={styles.greenCard}>
          <div className={styles.greenGlow} aria-hidden="true" />
          <div className={styles.greenCardInner}>
            <h2 className={styles.greenCardTitle}>Profil Proyek</h2>
            <p className={styles.greenCardDesc}>
              Pada bagian ini Anda diminta untuk membuat profil proyek dengan mengisi nama serta deskripsi proyek.
            </p>

            <div className={styles.field}>
              <label htmlFor="nama" className={styles.greenLabel}>
                Nama Proyek
              </label>
              <input
                id="nama"
                type="text"
                className={styles.greenInput}
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama Proyek"
                maxLength={150}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="deskripsi" className={styles.greenLabel}>
                Deskripsi Proyek
              </label>
              <textarea
                id="deskripsi"
                className={styles.greenTextarea}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Ringkasan cakupan wilayah, sumber data, atau catatan tim..."
              />
            </div>

            <div className={styles.greenActions}>
              <button type="button" className={styles.btnWhite} onClick={() => setShowCancelModal(true)}>
                Batalkan
              </button>
              <button type="submit" className={styles.btnGreenOutline} disabled={isPending}>
                {isPending ? "Menyimpan..." : "Selanjutnya →"}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* STEP 2: DESIGN LOKASI (14448:9817) */}
      {step === 2 && project ? (
        <form onSubmit={handleStep2Submit} className={styles.greenCard}>
          <div className={styles.greenGlow} aria-hidden="true" />
          <div className={styles.greenCardInner}>
            <h2 className={styles.greenCardTitle}>Design Lokasi</h2>
            <p className={styles.greenCardDesc}>
              Tentukan dan rancang batas wilayah pemantauan, zonasi wilayah administratif, dan titik pusat observasi spasial proyek.
            </p>

            <div className={styles.filterBarDark}>
              <div>
                <label htmlFor="kategori" className={styles.filterBarDarkLabel}>
                  Kategori
                </label>
                <select
                  id="kategori"
                  className={styles.greenSelect}
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as Kategori | "")}
                  required
                >
                  <option value="">Pilih Kategori</option>
                  <option value="penyakit">Persebaran Penyakit</option>
                  <option value="bencana">Persebaran Bencana Alam</option>
                </select>
              </div>
              <SearchableSelect
                id="provinsi"
                label="Provinsi"
                placeholder="Cari & pilih provinsi..."
                value={provinsi}
                options={provinceNames}
                onSelect={handleSelectProvince}
              />
              <SearchableSelect
                id="kabupaten"
                label="Kota / Kabupaten"
                placeholder={provinsi ? "Cari & pilih kota/kabupaten..." : "Pilih provinsi dahulu"}
                value={kabupaten}
                options={cityOptions}
                onSelect={setKabupaten}
                disabled={!provinsi}
              />
            </div>

            <div className={styles.mapWrap} style={{ borderColor: "rgba(255,255,255,0.25)", height: 380 }}>
              <GeoMap
                ref={mapRef}
                titik={[]}
                projects={[]}
                pickCenter={{ lat: latitude, lng: longitude, radiusKm: 15 }}
                onMapClick={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
              />
            </div>

            <div className={styles.greenActions}>
              <button type="button" className={styles.btnWhite} onClick={() => setStep(1)}>
                ← Sebelumnya
              </button>
              <button type="submit" className={styles.btnGreenOutline} disabled={isPending}>
                {isPending ? "Menyimpan..." : "Selanjutnya →"}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* STEP 3: DESIGN DATA (14448:9880) */}
      {step === 3 && project ? (
        <div className={styles.greenCard}>
          <div className={styles.greenGlow} aria-hidden="true" />
          <div className={styles.greenCardInner}>
            <h2 className={styles.greenCardTitle}>Design Data</h2>
            <p className={styles.greenCardDesc}>
              Unggah dan konfigurasikan berkas data spasial penyakit atau potensi bencana (CSV, GeoJSON, SHP). Pastikan atribut koordinat dan variabel kasus terpetakan dengan benar.
            </p>

            <div className={styles.dataHeaderRow}>
              <span>
                Unggah Berkas Data Spasial <span className={styles.dataRequiredMark}>*</span>
              </span>
              <span className={styles.dataFormatHint}>Format: .CSV, .GEOJSON, .SHP (Maks. 50MB)</span>
            </div>

            <div className={styles.whitePanel}>
              <input
                ref={fileInputRef}
                id="spatial-file-input"
                type="file"
                accept=".csv,.geojson,.json,.shp,.zip"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadSpatialFile(file);
                }}
              />
              <label
                htmlFor="spatial-file-input"
                className={`${styles.dropzoneClickable} ${isDragging ? styles.dropzoneDragging : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) uploadSpatialFile(file);
                }}
              >
                <span className={styles.dropzoneIconBox} aria-hidden="true">
                  <img src="/assets/cloud-upload.svg" alt="" width={26} height={19} />
                </span>
                <strong className={styles.dropzoneTitle}>
                  {isPending
                    ? "Mengunggah & memvalidasi berkas..."
                    : "Pilih berkas CSV (.csv) atau seret & lepas berkas data koordinat / spasial di sini"}
                </strong>
                <span className={styles.dropzoneSubtitle}>
                  Pastikan menyertakan kolom latitude, longitude, atau poligon geometri
                </span>
              </label>

              {project.nama_file || cases.length > 0 ? (
                <div className={styles.fileBar}>
                  <div className={styles.fileInfo}>
                    <span className={styles.fileIconBox} aria-hidden="true">
                      <img src="/assets/section-icon.svg" alt="" width={18} height={18} />
                    </span>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <strong style={{ fontSize: 13, color: "#0f172a" }}>
                          {project.nama_file ?? "Dataset Terunggah"}
                        </strong>
                        <span className={styles.resumeBadge}>Validated</span>
                      </div>
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        {angka(cases.length)} Baris Terbaca · CRS: EPSG:4326 (WGS84)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.btnRedOutline}
                    disabled={isPending}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Ganti Berkas
                  </button>
                </div>
              ) : null}
            </div>

            <div className={styles.whitePanel}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <img src="/assets/preview-eye.svg" alt="" width={15} height={15} aria-hidden="true" />
                  <strong
                    style={{
                      fontFamily: "var(--font-plus-jakarta-sans), sans-serif",
                      fontSize: 16,
                      fontWeight: 600,
                      color: "#1e293b",
                    }}
                  >
                    Pratinjau Data Spasial
                  </strong>
                </div>
                <span
                  style={{
                    fontFamily: "var(--font-jetbrains-mono), monospace",
                    fontSize: 12,
                    color: "#64748b",
                  }}
                >
                  Menampilkan {angka(cases.length)} entri data
                </span>
              </div>
              {cases.length > 0 ? (
                <div className={styles.tableWrap} style={{ marginTop: 0 }}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>ID KASUS</th>
                        <th>KELURAHAN / DESA</th>
                        <th>LATITUDE</th>
                        <th>LONGITUDE</th>
                        <th>STATUS KASUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cases.map((c, idx) => (
                        <tr key={c.id}>
                          <td
                            style={{
                              fontFamily: "var(--font-jetbrains-mono), monospace",
                              fontWeight: 600,
                              color: "#13653f",
                            }}
                          >
                            {c.id_kasus ?? `KSS-${String(idx + 1).padStart(3, "0")}`}
                          </td>
                          <td>{c.kelurahan_desa ?? c.desa ?? c.wilayah}</td>
                          <td
                            style={{
                              fontFamily: "var(--font-jetbrains-mono), monospace",
                              fontSize: 12,
                              color: "#64748b",
                            }}
                          >
                            {c.latitude.toFixed(6)}
                          </td>
                          <td
                            style={{
                              fontFamily: "var(--font-jetbrains-mono), monospace",
                              fontSize: 12,
                              color: "#64748b",
                            }}
                          >
                            {c.longitude.toFixed(6)}
                          </td>
                          <td>
                            <span
                              className={
                                c.level_status === "merah"
                                  ? styles.badgeMerah
                                  : c.level_status === "kuning"
                                    ? styles.badgeOranye
                                    : styles.badgeHijau
                              }
                            >
                              {c.status_kasus ??
                                (c.level_status === "merah"
                                  ? "Positif Aktif"
                                  : c.level_status === "kuning"
                                    ? "Waspada Klaster"
                                    : "Terkonfirmasi Lab")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ fontSize: 13, color: "#64748b" }}>
                  Belum ada data. Unggah file .CSV, .GeoJSON, atau .SHP untuk melihat pratinjau.
                </p>
              )}
            </div>

            <div className={styles.greenActions}>
              <button type="button" className={styles.btnWhite} onClick={() => setStep(2)}>
                ← Sebelumnya
              </button>
              <button
                type="button"
                className={styles.btnGreenOutline}
                disabled={isPending || cases.length === 0}
                onClick={goToStep4}
              >
                Selanjutnya →
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* STEP 4: RESUME PROYEK (14449:9944) */}
      {step === 4 && project ? (
        <div className={styles.greenCard}>
          <div className={styles.greenGlow} aria-hidden="true" />
          <div className={styles.greenCardInner}>
            <h2 className={styles.greenCardTitle}>Resume Proyek</h2>
            <p className={styles.greenCardDesc}>
              Ringkasan konfigurasi proyek surveilans spasial sebelum dipublikasikan ke sistem pemantauan aktif. Pastikan seluruh parameter telah sesuai.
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
            ) : null}

            <div className={styles.whitePanel}>
              <div className={styles.resumeList}>
                <div className={styles.resumeRow}>
                  <div>
                    <div className={styles.resumeKey}>Nama Proyek</div>
                    <div className={styles.resumeVal}>{resume?.nama ?? project.nama}</div>
                  </div>
                  <span className={styles.resumeBadge}>● Aktif</span>
                </div>

                <div className={styles.resumeRow}>
                  <div>
                    <div className={styles.resumeKey}>Lokasi Pemantauan</div>
                    <div className={styles.resumeVal}>
                      {[resume?.lokasi.kabupaten ?? project.kabupaten, resume?.lokasi.provinsi ?? project.provinsi]
                        .filter(Boolean)
                        .join(", ") || "-"}
                    </div>
                    <div className={styles.resumeSub}>{angka(resume?.file.jumlah_titik ?? cases.length)} Titik Lokasi</div>
                  </div>
                  <span className={styles.resumeRadius}>
                    Radius {resume?.lokasi.radius_km ?? project.radius_km ?? 15} KM
                  </span>
                </div>

                <div className={styles.resumeRow}>
                  <div>
                    <div className={styles.resumeKey}>File Data Spasial</div>
                    <div className={styles.resumeVal}>{resume?.file.nama_file ?? project.nama_file ?? "-"}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.greenActions}>
              <button type="button" className={styles.btnWhite} onClick={() => setStep(3)}>
                ← Sebelumnya
              </button>
              <button
                type="button"
                className={styles.btnGreenOutline}
                disabled={isPending || Boolean(resume && !resume.siap_terbit)}
                onClick={handlePublish}
              >
                {isPending ? "Menyimpan..." : "Selanjutnya →"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* CANCEL CONFIRMATION MODAL (14614:88176) */}
      {showCancelModal ? (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-labelledby="cancel-title">
          <div className={styles.modalCard}>
            <h3 id="cancel-title" className={styles.modalTitle}>
              Apakah Anda ingin batal?
            </h3>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalBtnCancel}
                onClick={() => router.push("/dashboard")}
              >
                Batalkan
              </button>
              <button
                type="button"
                className={styles.modalBtnContinue}
                onClick={() => setShowCancelModal(false)}
              >
                Lanjutkan →
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
