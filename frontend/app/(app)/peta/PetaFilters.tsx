"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { Kategori } from "../../lib/types";
import styles from "./peta.module.css";

type Props = {
  q: string;
  kategori?: Kategori;
  provinsi: string;
  kabupaten: string;
  provinsiOptions: string[];
  kabupatenOptions: string[];
};

export default function PetaFilters(props: Props) {
  const [kategori, setKategori] = useState<string>(props.kategori ?? "");
  const [provinsi, setProvinsi] = useState(props.provinsi);
  const [kabupaten, setKabupaten] = useState(props.kabupaten);
  const [kabupatenOptions, setKabupatenOptions] = useState(props.kabupatenOptions);

  async function onProvinsiChange(value: string) {
    setProvinsi(value);
    setKabupaten("");
    try {
      const params = new URLSearchParams();
      if (kategori) params.set("kategori", kategori);
      if (value) params.set("provinsi", value);
      const response = await fetch(`/api/peta/opsi?${params.toString()}`);
      if (response.ok) {
        setKabupatenOptions(((await response.json()) as { kabupaten: string[] }).kabupaten);
      }
    } catch {
      setKabupatenOptions([]);
    }
  }

  return (
    <div className={styles.filterSection}>
      <form action="/peta" method="get" className={styles.filterForm} role="search">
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
              placeholder="Cari Provinsi atau Kabupaten"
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
              aria-label="Kategori"
              name="kategori"
              value={kategori}
              onChange={(event) => setKategori(event.target.value)}
            >
              <option value="">Semua Kategori</option>
              <option value="penyakit">Peta Persebaran Penyakit</option>
              <option value="bencana">Peta Persebaran Bencana Alam</option>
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
              <option value="">Provinsi</option>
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
              <option value="">Kabupaten</option>
              {kabupatenOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <img src="/assets/select-arrow.svg" alt="" width={12} height={12} />
          </div>

          <button type="submit" className={styles.apply}>
            Terapkan
          </button>
        </div>
      </form>
    </div>
  );
}
