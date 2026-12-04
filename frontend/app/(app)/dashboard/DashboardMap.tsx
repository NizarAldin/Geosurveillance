"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import Link from "next/link";
import GeoMap, { type GeoMapHandle } from "../../_components/GeoMap";
import { angka, derajat } from "../../lib/format";
import type { Kategori, PetaProject, PetaTitik, PetaTitikDetail } from "../../lib/types";
import styles from "./dashboard.module.css";

type CategoryMapData = {
  titik: PetaTitik[];
  projects: PetaProject[];
};

type Props = {
  penyakit: CategoryMapData;
  bencana: CategoryMapData;
};

export default function DashboardMap({ penyakit, bencana }: Props) {
  const map = useRef<GeoMapHandle>(null);
  const [mode, setMode] = useState<Kategori>("penyakit");
  const [detail, setDetail] = useState<PetaTitikDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const active = mode === "bencana" ? bencana : penyakit;
  const pusat = active.projects.find((p) => p.pusat_latitude != null && p.pusat_longitude != null);
  const koordinat = pusat
    ? `WGS 84 • ${derajat(pusat.pusat_latitude!, "N", "S")}, ${derajat(pusat.pusat_longitude!, "E", "W")}`
    : "WGS 84 • Indonesia";

  function switchMode(next: Kategori) {
    setMode(next);
    setDetail(null);
  }

  async function selectPoint(id: number) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/peta/titik/${id}`);
      if (res.ok) {
        setDetail((await res.json()) as PetaTitikDetail);
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  return (
    <>
      <GeoMap
        ref={map}
        className={styles.leaflet}
        titik={active.titik}
        projects={active.projects}
        selectedId={detail?.id ?? null}
        onSelect={selectPoint}
      />

      <div className={styles.coords}>
        <img src="/assets/map-pin-coords.svg" alt="" width={14} height={14} />
        <span>{koordinat}</span>
      </div>

      {/* Strict separation switcher: Penyakit OR Bencana, never both */}
      <div className={styles.mapModeSwitch} role="tablist" aria-label="Pilih Kategori Peta">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "penyakit"}
          onClick={() => switchMode("penyakit")}
          className={`${styles.mapModeBtn} ${mode === "penyakit" ? styles.mapModeBtnActive : ""}`}
        >
          Peta Penyakit ({active === penyakit ? active.titik.length : penyakit.titik.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "bencana"}
          onClick={() => switchMode("bencana")}
          className={`${styles.mapModeBtn} ${mode === "bencana" ? styles.mapModeBtnActiveDisaster : ""}`}
        >
          Peta Bencana ({active === bencana ? active.titik.length : bencana.titik.length})
        </button>
      </div>

      <div className={styles.mapControls}>
        <button
          type="button"
          className={styles.ctrlSingle}
          aria-label="Tampilkan semua titik"
          onClick={() => map.current?.reset()}
        >
          <img src="/assets/map-north.svg" alt="" width={16} height={16} />
        </button>
        <button type="button" className={styles.ctrlTop} aria-label="Perbesar" onClick={() => map.current?.zoomIn()}>
          +
        </button>
        <button type="button" className={styles.ctrlBottom} aria-label="Perkecil" onClick={() => map.current?.zoomOut()}>
          −
        </button>
      </div>

      {loadingDetail || detail ? (
        <div className={styles.dashPopup}>
          {loadingDetail ? (
            <p className={styles.dashPopupMeta}>Memuat detail titik kasus...</p>
          ) : detail ? (
            <>
              <div className={styles.dashPopupHead}>
                <div>
                  <strong>{detail.wilayah}</strong>
                  <span>
                    {[detail.kabupaten_kota, detail.provinsi].filter(Boolean).join(", ")} ·{" "}
                    {detail.kategori_label ?? detail.kategori}
                  </span>
                </div>
                <button type="button" onClick={() => setDetail(null)} aria-label="Tutup">
                  ×
                </button>
              </div>
              <div className={styles.dashPopupStats}>
                <span
                  style={{
                    color: detail.is_terkendali
                      ? "#15803d"
                      : detail.tingkat === "tinggi"
                        ? "#bb0112"
                        : detail.tingkat === "sedang"
                          ? "#f97316"
                          : "#ca8a04",
                  }}
                >
                  {angka(detail.jumlah_kasus)} {detail.satuan} ({detail.status})
                </span>
                <Link href={`/peta?kategori=${detail.kategori}&aksi=${detail.id}`} className={styles.dashPopupLink}>
                  Buka di Peta Lengkap →
                </Link>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
