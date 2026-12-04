"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import GeoMap, { type GeoMapHandle, type MapLayerOptions } from "../../_components/GeoMap";
import { angka, waktuRelatif } from "../../lib/format";
import type { Kategori, PetaProject, PetaTitik, PetaTitikDetail } from "../../lib/types";
import LayerPanel from "./LayerPanel";
import styles from "./peta.module.css";

type Props = {
  kategori: Kategori;
  titik: PetaTitik[];
  projects: PetaProject[];
  legenda: { rendah: number; sedang?: number; tinggi: number };
  fokus: string;
  diperbaruiPada: string | null | undefined;
  jenisOptions?: string[];
  provinsiOptions?: string[];
  activeJenis?: string;
  activeProvinsi?: string;
  initialDetail: PetaTitikDetail | null;
  basePath: string;
};

export default function PetaMap({
  kategori,
  titik,
  projects,
  legenda,
  fokus,
  diperbaruiPada,
  initialDetail,
  basePath,
}: Props) {
  const mapRef = useRef<GeoMapHandle>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const [detail, setDetail] = useState<PetaTitikDetail | null>(initialDetail);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [layerOptions, setLayerOptions] = useState<Required<MapLayerOptions>>({
    lighting: "day",
    theme: "default",
    satellite: false,
    labels: true,
    poi: true,
  });

  useEffect(() => {
    setDetail(initialDetail);
  }, [initialDetail]);

  async function selectPoint(id: number) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/peta/titik/${id}`);
      if (res.ok) {
        const data = (await res.json()) as PetaTitikDetail;
        setDetail(data);
        const sep = basePath.includes("?") ? "&" : "?";
        window.history.replaceState(null, "", `${basePath}${sep}aksi=${id}`);
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  function closeDetail() {
    setDetail(null);
    window.history.replaceState(null, "", basePath);
  }

  function toggleFullscreen() {
    const el = sectionRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen?.();
    }
  }

  const isDisaster = kategori === "bencana";
  const selectedId = detail?.id ?? null;

  return (
    <section id="peta-map" ref={sectionRef} className={styles.mapSection}>
      <div className={styles.viewport}>
        <GeoMap
          ref={mapRef}
          className={styles.leaflet}
          titik={titik}
          projects={projects}
          selectedId={selectedId}
          onSelect={selectPoint}
          layerOptions={layerOptions}
        />

        {/* Map controls */}
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.controlSingle}
            aria-label="Tampilkan semua titik"
            onClick={() => mapRef.current?.reset()}
          >
            <img src="/assets/map-ctrl-compass.svg" alt="" width={13.333} height={15.833} />
          </button>
          <div className={styles.controlGroup}>
            <button
              type="button"
              className={styles.controlButton}
              aria-label="Perbesar"
              onClick={() => mapRef.current?.zoomIn()}
            >
              <img src="/assets/map-ctrl-plus.svg" alt="" width={11.667} height={11.667} />
            </button>
            <span className={styles.controlDivider} />
            <button
              type="button"
              className={styles.controlButton}
              aria-label="Perkecil"
              onClick={() => mapRef.current?.zoomOut()}
            >
              <img src="/assets/map-ctrl-minus.svg" alt="" width={11.667} height={1.667} />
            </button>
          </div>
        </div>

        {/* Detail Titik Kasus popup on click */}
        {loadingDetail ? (
          <div className={styles.popup}>
            <p className={styles.popupMeta}>Memuat detail titik kasus...</p>
          </div>
        ) : detail ? (
          <div className={styles.popup} role="dialog" aria-label="Detail Titik Kasus">
            <div className={styles.popupTitle}>
              <img src="/assets/popup-shield.svg" alt="" width={12} height={14} />
              <span>Detail Titik Kasus</span>
              <span
                className={`${styles.popupBadge} ${detail.tingkat === "tinggi" ? styles.popupBadgeHigh : styles.popupBadgeLow}`}
                style={
                  detail.is_terkendali
                    ? { background: "#15803d" }
                    : detail.tingkat === "sedang"
                      ? { background: "#f97316" }
                      : undefined
                }
              >
                {detail.status}
              </span>
              <button type="button" onClick={closeDetail} className={styles.popupClose} aria-label="Tutup">
                ×
              </button>
            </div>

            <div className={styles.detailHeader}>
              <h3 className={styles.detailWilayah}>{detail.wilayah}</h3>
              <p className={styles.detailSub}>
                {[detail.kabupaten_kota, detail.provinsi].filter(Boolean).join(", ")} ·{" "}
                <strong>{detail.kategori_label ?? detail.kategori}</strong>
              </p>
            </div>

            <div className={styles.detailGrid}>
              <div className={styles.detailStat}>
                <span>Jumlah {detail.satuan}</span>
                <strong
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
                  {angka(detail.jumlah_kasus)} {detail.satuan}
                </strong>
              </div>
              <div className={styles.detailStat}>
                <span>Proporsi Proyek</span>
                <strong>
                  {detail.proporsi_kasus_persen}% (#{detail.peringkat}/{detail.total_titik_project})
                </strong>
              </div>
              <div className={styles.detailStat}>
                <span>Koordinat</span>
                <strong>
                  {detail.latitude.toFixed(4)}, {detail.longitude.toFixed(4)}
                </strong>
              </div>
              <div className={styles.detailStat}>
                <span>Jarak dari Pusat</span>
                <strong>
                  {detail.jarak_dari_pusat_km != null ? `${detail.jarak_dari_pusat_km} km` : "-"}
                  {detail.di_dalam_radius != null
                    ? detail.di_dalam_radius
                      ? " (Dalam radius)"
                      : " (Luar radius)"
                    : ""}
                </strong>
              </div>
            </div>

            {detail.hasil_penyebaran && detail.asal_penyebaran ? (
              <div className={styles.propagationNote}>
                Titik hasil penyebaran dari <strong>{detail.asal_penyebaran.wilayah}</strong> (
                {detail.asal_penyebaran.jarak_km} km)
              </div>
            ) : null}

            <div className={styles.detailProjectBox}>
              <div className={styles.detailProjectName}>{detail.project.nama}</div>
              {detail.project.deskripsi ? (
                <p className={styles.detailProjectDesc}>{detail.project.deskripsi}</p>
              ) : null}
            </div>

            <div className={styles.detailRecTitle}>Rekomendasi Tindakan Publik</div>
            <ul className={styles.popupList}>
              {detail.rekomendasi.peringatan ? (
                <li className={styles.popupAlert}>
                  <img src="/assets/popup-alert.svg" alt="" width={12} height={17} />
                  <span>{detail.rekomendasi.peringatan}</span>
                </li>
              ) : null}
              {detail.rekomendasi.tindakan.map((tindakan, index) => (
                <li key={index} className={styles.popupItem}>
                  <img src="/assets/popup-check.svg" alt="" width={13.333} height={15.333} />
                  <span>{tindakan}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Legend */}
        <div className={styles.legend}>
          <div className={styles.legendTitle}>
            <img src="/assets/legend-icon.svg" alt="" width={12} height={10.5} />
            <span>Keterangan</span>
          </div>
          <ul className={styles.legendList}>
            <li>
              <span
                className={styles.legendDot}
                style={{ background: "#15803d", boxShadow: "0 0 0 2px rgba(21, 128, 61, 0.22)" }}
              />
              <span>Terkendali</span>
            </li>
            <li>
              <span
                className={styles.legendDot}
                style={{ background: "#eab308", boxShadow: "0 0 0 2px rgba(234, 179, 8, 0.25)" }}
              />
              <span>Rendah ({angka(legenda.rendah)})</span>
            </li>
            <li>
              <span
                className={styles.legendDot}
                style={{ background: "#f97316", boxShadow: "0 0 0 2px rgba(249, 115, 22, 0.22)" }}
              />
              <span>Sedang ({angka(legenda.sedang ?? 0)})</span>
            </li>
            <li>
              <span
                className={styles.legendDot}
                style={{ background: "#bb0112", boxShadow: "0 0 0 2px rgba(187, 1, 18, 0.2)" }}
              />
              <span>Tinggi ({angka(legenda.tinggi)})</span>
            </li>
          </ul>
          <span className={styles.legendRule} />
        </div>
      </div>

      {/* Meta bar */}
      <div className={styles.metaBar}>
        <div className={styles.metaLeft}>
          <span className={styles.liveDot} />
          <span className={styles.metaActive}>
            {isDisaster ? "PETA PERSEBARAN BENCANA AKTIF" : "PETA PERSEBARAN PENYAKIT AKTIF"}
          </span>
          <span className={styles.metaSep}>|</span>
          <span className={styles.metaText}>Fokus Wilayah Terpilih: {fokus}</span>
        </div>
        <div className={styles.metaRight}>
          <span className={styles.sync}>
            <img src="/assets/sync-icon.svg" alt="" width={10.667} height={10.667} />
            <span suppressHydrationWarning>Sinkronisasi data: {waktuRelatif(diperbaruiPada)}</span>
          </span>
          <button
            type="button"
            onClick={toggleFullscreen}
            className={styles.fullscreen}
            aria-label="Layar penuh"
          >
            <img src="/assets/fullscreen-icon.svg" alt="" width={13.5} height={13.5} />
          </button>
        </div>
      </div>

      {/* Scenes & quick filter removed */}
      <LayerPanel value={layerOptions} onChange={setLayerOptions} />
    </section>
  );
}
