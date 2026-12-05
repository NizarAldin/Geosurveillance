"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import Link from "next/link";
import GeoMap, { type GeoMapHandle, type MapLayerOptions } from "../../_components/GeoMap";
import { angka, derajat } from "../../lib/format";
import type { PetaProject, PetaTitik, PetaTitikDetail } from "../../lib/types";
import LayerPanel from "../peta/LayerPanel";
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
  const [detail, setDetail] = useState<PetaTitikDetail | null>(null);
  const [zoomedId, setZoomedId] = useState<number | null>(null);
  const [hoverSide, setHoverSide] = useState<"left" | "right" | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [layerOptions, setLayerOptions] = useState<Required<MapLayerOptions>>({
    lighting: "day",
    theme: "default",
    satellite: false,
    labels: true,
    poi: true,
  });

  const allTitik = [...penyakit.titik, ...bencana.titik];
  const allProjects = [...penyakit.projects, ...bencana.projects];
  const pusat = allProjects.find((p) => p.pusat_latitude != null && p.pusat_longitude != null);
  const koordinat = pusat
    ? `WGS 84 • ${derajat(pusat.pusat_latitude!, "N", "S")}, ${derajat(pusat.pusat_longitude!, "E", "W")}`
    : "WGS 84 • Indonesia";

  async function hoverPoint(id: number, side: "left" | "right") {
    setHoverSide(side);
    if (detail?.id === id) return;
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

  async function selectPoint(id: number) {
    setHoverSide(null);
    setZoomedId(id);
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
        titik={allTitik}
        projects={allProjects}
        selectedId={zoomedId}
        onSelect={selectPoint}
        onHover={hoverPoint}
        layerOptions={layerOptions}
      />

      <div className={styles.coords}>
        <img src="/assets/map-pin-coords.svg" alt="" width={14} height={14} />
        <span>{koordinat}</span>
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
        <button
          type="button"
          className={styles.ctrlSingle}
          aria-label="Opsi Layer Peta"
          onClick={() => setShowLayers((prev) => !prev)}
        >
          <img src="/assets/map-layers.svg" alt="" width={15} height={16} />
        </button>
      </div>

      {showLayers ? (
        <LayerPanel value={layerOptions} onChange={setLayerOptions} style={{ top: 16, right: 64 }} />
      ) : null}

      {loadingDetail || detail ? (
        <div
          className={styles.dashPopup}
          style={
            hoverSide === "left"
              ? { left: 16, right: "auto", pointerEvents: "none" }
              : hoverSide === "right"
                ? { left: "auto", right: 16, pointerEvents: "none" }
                : undefined
          }
        >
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
                <button
                  type="button"
                  onClick={() => {
                    setDetail(null);
                    setZoomedId(null);
                    setHoverSide(null);
                  }}
                  aria-label="Tutup"
                >
                  ×
                </button>
              </div>
              <div className={styles.dashPopupStats}>
                <span
                  style={{
                    color:
                      detail.tingkat === "tinggi"
                        ? "#bb0112"
                        : detail.tingkat === "sedang"
                          ? "#ca8a04"
                          : "#15803d",
                  }}
                >
                  {angka(detail.jumlah_kasus)} {detail.satuan} ({detail.status})
                </span>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
