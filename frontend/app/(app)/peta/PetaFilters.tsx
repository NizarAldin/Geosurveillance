"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState } from "react";
import type { Kategori, Tingkat } from "../../lib/types";
import styles from "./peta.module.css";

type Props = {
  q: string;
  kategori: Kategori;
  jenis: string;
  provinsi: string;
  kabupaten: string;
  tingkat: Tingkat | "";
  minKasus: string;
  maxKasus: string;
  jenisOptions: string[];
  provinsiOptions: string[];
  kabupatenOptions: string[];
};

const CASE_PRESETS = [
  { id: "all", label: "Semua Jumlah Kasus", min: "", max: "" },
  { id: "small", label: "Kecil (< 50)", min: "0", max: "49" },
  { id: "medium", label: "Sedang (51 – 199)", min: "50", max: "200" },
  { id: "large", label: "Besar (> 200)", min: "201", max: "" },
  { id: "custom", label: "Rentang Kustom", min: "", max: "" },
] as const;

function detectPreset(min: string, max: string): string {
  if (!min && !max) return "all";
  if (min === "0" && max === "49") return "small";
  if (min === "50" && max === "200") return "medium";
  if (min === "201" && !max) return "large";
  return "custom";
}

export default function PetaFilters(props: Props) {
  const [provinsi, setProvinsi] = useState(props.provinsi);
  const [kabupaten, setKabupaten] = useState(props.kabupaten);
  const [kabupatenOptions, setKabupatenOptions] = useState(props.kabupatenOptions);
  const [preset, setPreset] = useState(() => detectPreset(props.minKasus, props.maxKasus));
  const [minKasus, setMinKasus] = useState(props.minKasus);
  const [maxKasus, setMaxKasus] = useState(props.maxKasus);

  const isDisaster = props.kategori === "bencana";
  const unitLabel = isDisaster ? "kejadian" : "kasus";

  async function onProvinsiChange(value: string) {
    setProvinsi(value);
    setKabupaten("");
    try {
      const params = new URLSearchParams({ kategori: props.kategori });
      if (value) params.set("provinsi", value);
      const response = await fetch(`/api/peta/opsi?${params.toString()}`);
      if (response.ok) {
        setKabupatenOptions(((await response.json()) as { kabupaten: string[] }).kabupaten);
      }
    } catch {
      setKabupatenOptions([]);
    }
  }

  function onPresetChange(nextId: string) {
    setPreset(nextId);
    const found = CASE_PRESETS.find((p) => p.id === nextId);
    if (found && nextId !== "custom") {
      setMinKasus(found.min);
      setMaxKasus(found.max);
    }
  }

  return (
    <div className={styles.filterSection}>
      {/* Strictly separated map mode switcher: Penyakit OR Bencana, never both */}
      <div className={styles.modeBar} role="tablist" aria-label="Pilih Peta Persebaran">
        <Link
          href="/peta?kategori=penyakit"
          role="tab"
          aria-selected={props.kategori === "penyakit"}
          className={`${styles.modeTab} ${props.kategori === "penyakit" ? styles.modeTabActiveDisease : ""}`}
        >
          <span className={styles.modeDotDisease} />
          <div>
            <strong>Peta Persebaran Penyakit</strong>
            <small>DBD, Malaria, ISPA, Campak &amp; lainnya</small>
          </div>
        </Link>
        <Link
          href="/peta?kategori=bencana"
          role="tab"
          aria-selected={props.kategori === "bencana"}
          className={`${styles.modeTab} ${props.kategori === "bencana" ? styles.modeTabActiveDisaster : ""}`}
        >
          <span className={styles.modeDotDisaster} />
          <div>
            <strong>Peta Persebaran Bencana</strong>
            <small>Banjir, Tanah Longsor, Gempa, Karhutla &amp; lainnya</small>
          </div>
        </Link>
      </div>

      <form action="/peta" method="get" className={styles.filterForm} role="search">
        <input type="hidden" name="kategori" value={props.kategori} />

        <div className={styles.search}>
          <label className={styles.searchField}>
            <svg className={styles.searchIcon} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={props.q}
              className={styles.searchInput}
              placeholder={
                isDisaster
                  ? "Cari kecamatan, kabupaten, provinsi, atau jenis bencana..."
                  : "Cari kecamatan, kabupaten, provinsi, atau jenis penyakit..."
              }
            />
          </label>
          <button type="submit" className={styles.searchButton}>
            <span>Cari</span>
            <img src="/assets/icon-search.svg" alt="" width={24} height={24} />
          </button>
        </div>

        <div className={styles.filters}>
          <div className={styles.select}>
            <select
              aria-label={isDisaster ? "Jenis Bencana" : "Jenis Penyakit"}
              name="jenis"
              defaultValue={props.jenis}
              className={styles.selectMedium}
            >
              <option value="">{isDisaster ? "Semua Jenis Bencana" : "Semua Jenis Penyakit"}</option>
              {props.jenisOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <img src="/assets/select-arrow.svg" alt="" width={12} height={12} />
          </div>

          <div className={styles.select}>
            <select
              aria-label="Provinsi"
              name="provinsi"
              value={provinsi}
              onChange={(event) => onProvinsiChange(event.target.value)}
            >
              <option value="">Semua Provinsi</option>
              {props.provinsiOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <img src="/assets/select-arrow.svg" alt="" width={14} height={14} />
          </div>

          <div className={styles.select}>
            <select
              aria-label="Kabupaten"
              name="kabupaten"
              value={kabupaten}
              onChange={(event) => setKabupaten(event.target.value)}
            >
              <option value="">Semua Kabupaten</option>
              {kabupatenOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <img src="/assets/select-arrow.svg" alt="" width={12} height={12} />
          </div>

          <div className={styles.select}>
            <select aria-label="Tingkat Risiko" name="tingkat" defaultValue={props.tingkat}>
              <option value="">Semua Tingkat Risiko</option>
              <option value="tinggi">Tinggi (&gt;200)</option>
              <option value="sedang">Sedang (51–199)</option>
              <option value="rendah">Rendah (&lt;50)</option>
            </select>
            <img src="/assets/select-arrow.svg" alt="" width={12} height={12} />
          </div>

          <div className={styles.select}>
            <select
              aria-label={`Ukuran Jumlah ${unitLabel}`}
              value={preset}
              onChange={(event) => onPresetChange(event.target.value)}
            >
              {CASE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id === "all" ? `Semua Jumlah (${unitLabel})` : p.label}
                </option>
              ))}
            </select>
            <img src="/assets/select-arrow.svg" alt="" width={12} height={12} />
          </div>

          {preset === "custom" ? (
            <div className={styles.rangeGroup}>
              <input
                type="number"
                min={0}
                name="min_kasus"
                value={minKasus}
                onChange={(e) => setMinKasus(e.target.value)}
                placeholder="Min"
                className={styles.rangeInput}
                aria-label={`Minimal ${unitLabel}`}
              />
              <span className={styles.rangeDash}>–</span>
              <input
                type="number"
                min={0}
                name="max_kasus"
                value={maxKasus}
                onChange={(e) => setMaxKasus(e.target.value)}
                placeholder="Maks"
                className={styles.rangeInput}
                aria-label={`Maksimal ${unitLabel}`}
              />
            </div>
          ) : (
            <>
              {minKasus ? <input type="hidden" name="min_kasus" value={minKasus} /> : null}
              {maxKasus ? <input type="hidden" name="max_kasus" value={maxKasus} /> : null}
            </>
          )}

          <button type="submit" className={styles.apply}>
            Terapkan Filter
          </button>

          <Link href={`/peta?kategori=${props.kategori}`} className={styles.resetFilter}>
            Reset
          </Link>
        </div>
      </form>
    </div>
  );
}
