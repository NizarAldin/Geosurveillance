"use client";

import { useMemo, useRef, useState } from "react";
import GeoMap, { type GeoMapHandle } from "../../../_components/GeoMap";
import { angka } from "../../../lib/format";
import type {
  PetaProject,
  PetaTitik,
  ProjectCase,
  ProjectResponse,
  ProjectResume,
} from "../../../lib/types";
import styles from "../new/wizard.module.css";

type Props = {
  initialProject: ProjectResponse;
  initialCases: ProjectCase[];
  initialResume: ProjectResume;
};

export default function ProjectDetailClient({
  initialProject,
  initialCases,
  initialResume,
}: Props) {
  const mapRef = useRef<GeoMapHandle>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [detailCaseId, setDetailCaseId] = useState<number | null>(null);
  const [hoverSide, setHoverSide] = useState<"left" | "right" | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [hasilFilter, setHasilFilter] = useState("");

  const activeCase = useMemo(
    () => initialCases.find((c) => c.id === detailCaseId) ?? null,
    [initialCases, detailCaseId],
  );

  const mapTitik: PetaTitik[] = useMemo(
    () =>
      initialCases.map((c) => ({
        id: c.id,
        project_id: initialProject.id,
        wilayah: c.wilayah,
        latitude: c.latitude,
        longitude: c.longitude,
        jumlah_kasus: c.jumlah_kasus,
        tingkat: c.level_status === "merah" ? "tinggi" : c.level_status === "kuning" ? "sedang" : "rendah",
        hasil_penyebaran: Boolean(c.is_propagated),
        is_terkendali: Boolean(c.is_terkendali),
        kategori: initialProject.kategori ?? "penyakit",
        jenis: initialProject.jenis,
        kabupaten_kota: c.kab_kota ?? initialProject.kabupaten,
        provinsi: initialProject.provinsi,
      })),
    [initialCases, initialProject],
  );

  const mapProjects: PetaProject[] = useMemo(
    () => [
      {
        id: initialProject.id,
        nama: initialProject.nama,
        kategori: initialProject.kategori,
        jenis: initialProject.jenis,
        provinsi: initialProject.provinsi,
        kabupaten: initialProject.kabupaten,
        pusat_latitude: initialProject.latitude,
        pusat_longitude: initialProject.longitude,
        radius_km: initialProject.radius_km,
      },
    ],
    [initialProject],
  );

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialCases.filter((c) => {
      if (hasilFilter) {
        const h = (c.hasil ?? "").toLowerCase();
        if (h !== hasilFilter.toLowerCase()) return false;
      }
      if (!q) return true;
      const hay = [
        c.id_kasus,
        c.kelurahan_desa,
        c.status_kasus,
        c.tgl_kirim,
        c.jenis_kiriman,
        c.pengirim,
        c.pemilik_faskes,
        c.desa,
        c.kecamatan,
        c.kab_kota,
        c.spesimen,
        c.lab_uji,
        c.hasil,
        c.wilayah,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [initialCases, searchQuery, hasilFilter]);

  const totalJml = useMemo(
    () => initialCases.reduce((sum, c) => sum + (c.jml ?? c.jumlah_kasus ?? 0), 0),
    [initialCases],
  );

  return (
    <div className={styles.page} style={{ maxWidth: "100%" }}>
      {/* Top project title bar (14621:88381) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "16px 24px",
          background: "#fff",
          borderRadius: 16,
          boxShadow: "2px 4px 12.5px rgba(93, 121, 133, 0.12)",
          marginBottom: 20,
        }}
      >
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a" }}>{initialProject.nama}</h1>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "4px 12px",
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
            background: initialProject.status === "terbit" ? "#dcfce7" : "#fef3c7",
            color: initialProject.status === "terbit" ? "#15803d" : "#b45309",
          }}
        >
          {initialProject.status === "terbit" ? "Aktif & Terverifikasi" : "Draft"}
        </span>
      </div>

      {/* Interactive map card */}
      <div
        style={{
          position: "relative",
          height: 440,
          borderRadius: 20,
          overflow: "hidden",
          background: "#e2e8f0",
          boxShadow: "2px 4px 12.5px rgba(93, 121, 133, 0.14)",
          marginBottom: 20,
        }}
      >
        <GeoMap
          ref={mapRef}
          titik={mapTitik}
          projects={mapProjects}
          selectedId={selectedCaseId}
          onSelect={(id) => {
            setSelectedCaseId(id);
            setDetailCaseId(id);
            setHoverSide(null);
          }}
          onHover={(id, side) => {
            setDetailCaseId(id);
            setHoverSide(side);
          }}
        />

        {/* Left floating map controls */}
        <div
          style={{
            position: "absolute",
            top: 16,
            left: 16,
            zIndex: 3,
            display: "flex",
            flexDirection: "column",
            background: "#fff",
            borderRadius: 10,
            boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
            overflow: "hidden",
          }}
        >
          <button
            type="button"
            aria-label="Reset tampilan peta"
            onClick={() => mapRef.current?.reset()}
            style={{ width: 36, height: 36, border: 0, background: "#fff", cursor: "pointer", fontWeight: 700 }}
          >
            ⌖
          </button>
          <button
            type="button"
            aria-label="Perbesar"
            onClick={() => mapRef.current?.zoomIn()}
            style={{
              width: 36,
              height: 36,
              border: 0,
              borderTop: "1px solid #e2e8f0",
              background: "#fff",
              cursor: "pointer",
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            +
          </button>
          <button
            type="button"
            aria-label="Perkecil"
            onClick={() => mapRef.current?.zoomOut()}
            style={{
              width: 36,
              height: 36,
              border: 0,
              borderTop: "1px solid #e2e8f0",
              background: "#fff",
              cursor: "pointer",
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            −
          </button>
        </div>

        {/* Bottom-left legend pill */}
        <div
          style={{
            position: "absolute",
            left: 16,
            bottom: 16,
            zIndex: 3,
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "8px 14px",
            background: "rgba(255, 255, 255, 0.96)",
            borderRadius: 999,
            boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
            fontSize: 12,
            fontWeight: 600,
            color: "#334155",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#15803d" }} />
            Rendah
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#eab308" }} />
            Sedang
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#bb0112" }} />
            Tinggi
          </span>
        </div>

        {/* Detail Titik Kasus popup on hover / click */}
        {activeCase ? (
          <div
            role="dialog"
            aria-label="Detail Titik Kasus"
            style={{
              position: "absolute",
              top: 16,
              left: hoverSide === "left" ? 64 : "auto",
              right: hoverSide === "left" ? "auto" : 16,
              zIndex: 4,
              width: "min(340px, calc(100% - 80px))",
              padding: "14px 16px",
              background: "rgba(255, 255, 255, 0.98)",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              boxShadow: "0 16px 32px rgba(15, 23, 42, 0.16)",
              pointerEvents: hoverSide ? "none" : "auto",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "#0e682f", textTransform: "uppercase" }}>
                  Detail Titik Kasus
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                  {activeCase.kelurahan_desa ?? activeCase.wilayah}
                </div>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  {[activeCase.kab_kota ?? initialProject.kabupaten, initialProject.provinsi].filter(Boolean).join(", ")}
                </div>
              </div>
              {!hoverSide ? (
                <button
                  type="button"
                  aria-label="Tutup"
                  onClick={() => {
                    setDetailCaseId(null);
                    setSelectedCaseId(null);
                    setHoverSide(null);
                  }}
                  style={{
                    border: 0,
                    background: "transparent",
                    fontSize: 18,
                    lineHeight: 1,
                    color: "#64748b",
                    cursor: "pointer",
                    padding: 2,
                  }}
                >
                  ×
                </button>
              ) : null}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div style={{ padding: "8px 10px", background: "#f8fafc", borderRadius: 8 }}>
                <div style={{ fontSize: 11, color: "#64748b" }}>Jumlah Laporan</div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color:
                      activeCase.level_status === "merah"
                        ? "#bb0112"
                        : activeCase.level_status === "kuning"
                          ? "#ca8a04"
                          : "#15803d",
                  }}
                >
                  {angka(activeCase.jumlah_kasus)}
                </div>
              </div>
              <div style={{ padding: "8px 10px", background: "#f8fafc", borderRadius: 8 }}>
                <div style={{ fontSize: 11, color: "#64748b" }}>Status</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                  {activeCase.status_kasus ??
                    (activeCase.level_status === "merah"
                      ? "Waspada Tinggi"
                      : activeCase.level_status === "kuning"
                        ? "Waspada Sedang"
                        : "Terkendali")}
                </div>
              </div>
              <div style={{ gridColumn: "span 2", padding: "8px 10px", background: "#f8fafc", borderRadius: 8 }}>
                <div style={{ fontSize: 11, color: "#64748b" }}>Koordinat</div>
                <div style={{ fontFamily: "var(--font-jetbrains-mono), monospace", fontSize: 12, fontWeight: 600, color: "#334155" }}>
                  {activeCase.latitude.toFixed(4)}, {activeCase.longitude.toFixed(4)}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Read-only data table card (14621:88381) */}
      <div
        style={{
          background: "#fff",
          borderRadius: 20,
          padding: "20px 24px",
          boxShadow: "2px 4px 12.5px rgba(93, 121, 133, 0.12)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pengirim, desa, atau laboratorium..."
              style={{
                width: 300,
                maxWidth: "100%",
                padding: "9px 14px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                fontSize: 13,
                outline: "none",
              }}
            />
            <select
              value={hasilFilter}
              onChange={(e) => setHasilFilter(e.target.value)}
              aria-label="Filter Hasil"
              style={{
                padding: "9px 14px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                fontSize: 13,
                background: "#fff",
                color: "#334155",
              }}
            >
              <option value="">Semua Hasil</option>
              <option value="Positif">Positif</option>
              <option value="Negatif">Negatif</option>
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#64748b" }}>
            <span>Total Terdata:</span>
            <span
              style={{
                padding: "5px 12px",
                borderRadius: 8,
                background: "#f1f5f9",
                color: "#0f172a",
                fontWeight: 700,
              }}
            >
              {angka(totalJml || initialResume.file.total_kasus)} Kasus
            </span>
          </div>
        </div>

        {filteredCases.length > 0 ? (
          <div className={styles.tableWrap} style={{ marginTop: 0 }}>
            <table className={`${styles.table} ${styles.detailTable}`}>
              <thead>
                <tr>
                  <th>ID KASUS</th>
                  <th>KELURAHAN / DESA</th>
                  <th>LATITUDE</th>
                  <th>LONGITUDE</th>
                  <th>STATUS KASUS</th>
                  <th>TGL KIRIM</th>
                  <th>JENIS KIRIMAN</th>
                  <th>PENGIRIM</th>
                  <th>PEMILIK / FASKES</th>
                  <th>DESA</th>
                  <th>KECAMATAN</th>
                  <th>KAB/KOTA</th>
                  <th>SPESIMEN</th>
                  <th style={{ textAlign: "center" }}>JML</th>
                  <th>LAB UJI</th>
                  <th style={{ textAlign: "center" }}>HASIL</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.map((c, idx) => {
                  const hasilText = c.hasil ?? (c.level_status === "merah" ? "Positif" : "Negatif");
                  const isPositif = hasilText.toLowerCase() === "positif";
                  const statusKasusText =
                    c.status_kasus ??
                    (c.level_status === "merah"
                      ? "Waspada Tinggi"
                      : c.level_status === "kuning"
                        ? "Waspada Sedang"
                        : "Terkendali");
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCaseId(c.id)}
                      style={{
                        cursor: "pointer",
                        background: selectedCaseId === c.id ? "#f0fdf4" : undefined,
                      }}
                    >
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
                          {statusKasusText}
                        </span>
                      </td>
                      <td>{c.tgl_kirim ?? "-"}</td>
                      <td>{c.jenis_kiriman ?? "-"}</td>
                      <td>{c.pengirim ?? "-"}</td>
                      <td>{c.pemilik_faskes ?? "-"}</td>
                      <td>{c.desa ?? c.kelurahan_desa ?? c.wilayah}</td>
                      <td>{c.kecamatan ?? "-"}</td>
                      <td>{c.kab_kota ?? initialProject.kabupaten ?? "-"}</td>
                      <td>{c.spesimen ?? "-"}</td>
                      <td style={{ textAlign: "center" }}>{angka(c.jml ?? c.jumlah_kasus)}</td>
                      <td>{c.lab_uji ?? "-"}</td>
                      <td style={{ textAlign: "center" }}>
                        <span className={isPositif ? styles.detailHasilPositif : styles.detailHasilNegatif}>
                          {hasilText}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ fontSize: 13, color: "#64748b", padding: "12px 0" }}>
            Tidak ada data yang cocok.
          </p>
        )}
      </div>
    </div>
  );
}
