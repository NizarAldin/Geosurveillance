/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { ApiError, query } from "../../lib/api/http";
import {
  getPetaHasil,
  getPetaOpsi,
  getPetaRingkasan,
  getPetaTitik,
  getTitikDetail,
} from "../../lib/api/peta";
import { angka } from "../../lib/format";
import type { Kategori, Tingkat } from "../../lib/types";
import PetaFilters from "./PetaFilters";
import PetaMap from "./PetaMap";
import styles from "./peta.module.css";

export const metadata: Metadata = {
  title: "Peta Publik | GeoSurveillance",
};

type SearchParams = {
  q?: string;
  kategori?: string;
  jenis?: string;
  provinsi?: string;
  kabupaten?: string;
  tingkat?: string;
  min_kasus?: string;
  max_kasus?: string;
  halaman?: string;
  aksi?: string;
};

function parseOptionalInt(raw?: string): number | undefined {
  if (!raw || !raw.trim()) return undefined;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function PetaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;

  // Enforce strict separation: always either "penyakit" OR "bencana", never both at once.
  const kategori: Kategori = sp.kategori === "bencana" ? "bencana" : "penyakit";
  const tingkat: Tingkat | undefined =
    sp.tingkat === "tinggi" || sp.tingkat === "sedang" || sp.tingkat === "rendah"
      ? sp.tingkat
      : undefined;
  const minKasus = parseOptionalInt(sp.min_kasus);
  const maxKasus = parseOptionalInt(sp.max_kasus);

  const filter = {
    q: sp.q?.trim() || undefined,
    kategori,
    jenis: sp.jenis?.trim() || undefined,
    provinsi: sp.provinsi?.trim() || undefined,
    kabupaten: sp.kabupaten?.trim() || undefined,
    tingkat,
    min_kasus: minKasus,
    max_kasus: maxKasus,
  };
  const halaman = Math.max(1, Number.parseInt(sp.halaman ?? "", 10) || 1);
  const aksi = Number.parseInt(sp.aksi ?? "", 10) || null;

  let backendDown = false;
  const load = async <T,>(promise: Promise<T>): Promise<T | null> => {
    try {
      return await promise;
    } catch (error) {
      if (error instanceof ApiError) {
        backendDown = true;
        return null;
      }
      throw error;
    }
  };

  const [opsi, ringkasan, petaTitik, hasil, initialDetail] = await Promise.all([
    load(getPetaOpsi(filter.provinsi, kategori)),
    load(getPetaRingkasan(filter)),
    load(getPetaTitik(filter)),
    load(getPetaHasil(filter, halaman)),
    aksi ? load(getTitikDetail(aksi)) : Promise.resolve(null),
  ]);

  const legenda = petaTitik?.legenda ?? ringkasan?.legenda ?? { rendah: 0, tinggi: 0 };
  const items = hasil?.items ?? [];
  const totalHalaman = Math.max(1, hasil?.total_halaman ?? 1);

  const listPath = (extra: Record<string, string | number | undefined> = {}) =>
    `/peta${query({ ...filter, ...extra })}`;
  const basePath = listPath({ halaman: halaman > 1 ? halaman : undefined });
  const fokusParts = [filter.jenis, filter.kabupaten ?? filter.provinsi].filter(Boolean);
  const fokus = fokusParts.length > 0 ? fokusParts.join(" · ") : "Semua Wilayah";

  return (
    <div className={styles.page}>
      {backendDown ? (
        <p className={styles.notice} role="alert">
          Data peta tidak dapat dimuat. Pastikan backend berjalan, lalu muat ulang halaman.
        </p>
      ) : null}

      {/* Separated Map Mode Tabs + Search + Area/Category/Case-Size Filters */}
      <PetaFilters
        key={`${filter.kategori}|${filter.q}|${filter.jenis}|${filter.provinsi}|${filter.kabupaten}|${filter.tingkat}|${minKasus ?? ""}|${maxKasus ?? ""}`}
        q={filter.q ?? ""}
        kategori={kategori}
        jenis={filter.jenis ?? ""}
        provinsi={filter.provinsi ?? ""}
        kabupaten={filter.kabupaten ?? ""}
        tingkat={filter.tingkat ?? ""}
        minKasus={minKasus !== undefined ? String(minKasus) : ""}
        maxKasus={maxKasus !== undefined ? String(maxKasus) : ""}
        jenisOptions={opsi?.jenis ?? []}
        provinsiOptions={opsi?.provinsi ?? []}
        kabupatenOptions={opsi?.kabupaten ?? []}
      />

      {/* Interactive Mapbox Map + Detail Titik Kasus + Layers */}
      <PetaMap
        kategori={kategori}
        titik={petaTitik?.titik ?? []}
        projects={petaTitik?.projects ?? []}
        legenda={legenda}
        fokus={fokus}
        diperbaruiPada={ringkasan?.diperbarui_pada}
        jenisOptions={opsi?.jenis ?? []}
        provinsiOptions={opsi?.provinsi ?? []}
        activeJenis={filter.jenis ?? ""}
        activeProvinsi={filter.provinsi ?? ""}
        initialDetail={initialDetail}
        basePath={basePath}
      />

      {/* Results Table */}
      <section className={styles.results}>
        <div className={styles.resultsBadge}>
          <img src="/assets/section-icon.svg" alt="" width={15} height={15} />
          <h2>
            Hasil Pencarian ({kategori === "bencana" ? "Peta Persebaran Bencana" : "Peta Persebaran Penyakit"})
          </h2>
        </div>

        <div className={styles.tableCard}>
          <div className={styles.tableScroll}>
            <div className={styles.table} role="table">
              <div className={`${styles.row} ${styles.headRow}`} role="row">
                <span role="columnheader">Wilayah</span>
                <span role="columnheader">Kabupaten/Kota</span>
                <span role="columnheader">Kategori</span>
                <span role="columnheader" className={styles.center}>
                  Total {kategori === "bencana" ? "Kejadian" : "Kasus"}
                </span>
                <span role="columnheader" className={styles.center}>
                  Status
                </span>
                <span role="columnheader" className={styles.center}>
                  Aksi
                </span>
              </div>
              {items.length === 0 ? (
                <p className={styles.emptyRow}>Tidak ada data yang cocok dengan filter ini.</p>
              ) : null}
              {items.map((row) => {
                const terkendali = Boolean(row.is_terkendali);
                const rendah = row.tingkat === "rendah";
                const sedang = row.tingkat === "sedang";
                return (
                  <div key={row.id} className={`${styles.row} ${styles.bodyRow}`} role="row">
                    <span className={styles.region} role="cell">
                      <span
                        className={`${styles.regionDot} ${rendah && !terkendali ? styles.dotLow : ""}`}
                        style={
                          terkendali
                            ? { background: "#15803d" }
                            : sedang
                              ? { background: "#f97316" }
                              : undefined
                        }
                      />
                      {row.wilayah}
                    </span>
                    <span className={styles.district} role="cell">
                      {row.kabupaten_kota ?? "-"}
                    </span>
                    <span className={styles.category} role="cell">
                      <img
                        src="/assets/table-icon-disease.svg"
                        alt=""
                        width={13.333}
                        height={13.333}
                      />
                      {row.kategori_label ?? "-"}
                    </span>
                    <span
                      className={`${styles.total} ${rendah && !terkendali ? styles.totalLow : ""} ${styles.center}`}
                      style={
                        terkendali
                          ? { color: "#15803d" }
                          : sedang
                            ? { color: "#ea580c" }
                            : undefined
                      }
                      role="cell"
                    >
                      {angka(row.total_kasus)}
                      <small className={styles.unit}>{row.satuan}</small>
                    </span>
                    <span className={styles.center} role="cell">
                      <span
                        className={`${styles.statusBadge} ${rendah && !terkendali ? styles.statusLow : ""}`}
                        style={
                          terkendali
                            ? { background: "#15803d", color: "#fff" }
                            : sedang
                              ? { background: "#f97316", color: "#fff" }
                              : undefined
                        }
                      >
                        {row.status}
                      </span>
                    </span>
                    <span className={styles.center} role="cell">
                      <Link
                        href={`${listPath({ halaman: halaman > 1 ? halaman : undefined, aksi: row.id })}#peta-map`}
                        className={styles.actionButton}
                      >
                        Lihat Aksi <span aria-hidden="true">→</span>
                      </Link>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.tableFoot}>
            <div className={styles.tableInfo}>
              <span>
                Menampilkan <strong>{items.length}</strong> dari{" "}
                <strong>{angka(hasil?.total_kecamatan_terpantau ?? 0)}</strong> total kecamatan terpantau
              </span>
              <span className={styles.bullet}>•</span>
              <span className={styles.valid}>
                <img src="/assets/verified-icon.svg" alt="" width={14.667} height={14} />
                {kategori === "bencana" ? "Data Valid BNPB / BPBD" : "Data Valid Kemenkes RI"}
              </span>
            </div>
            <div className={styles.pager}>
              {halaman > 1 ? (
                <Link href={listPath({ halaman: halaman - 1 })} className={styles.pagerPrev}>
                  Sebelumnya
                </Link>
              ) : (
                <span className={`${styles.pagerPrev} ${styles.pagerOff}`} aria-disabled="true">
                  Sebelumnya
                </span>
              )}
              <span className={styles.pagerPage}>
                {halaman} / {totalHalaman}
              </span>
              {halaman < totalHalaman ? (
                <Link href={listPath({ halaman: halaman + 1 })} className={styles.pagerNext}>
                  Berikutnya
                </Link>
              ) : (
                <span className={`${styles.pagerNext} ${styles.pagerOff}`} aria-disabled="true">
                  Berikutnya
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrand}>
            <div className={styles.footerBrandHead}>
              <span className={styles.footerLogo}>
                <img src="/assets/footer-logo-icon.svg" alt="" width={16.667} height={16.667} />
              </span>
              <span className={styles.footerName}>GeoSurveillance Indonesia</span>
            </div>
            <p className={styles.footerText}>
              Platform geospasial terpadu untuk pemantauan persebaran penyakit menular
              dan potensi bencana regional seluruh provinsi dan kabupaten/kota di
              Indonesia. Dikelola untuk transparansi data kesehatan masyarakat sipil.
            </p>
          </div>
          <div className={styles.footerCol}>
            <h4>Pusat Kontak &amp; Darurat</h4>
            <a href="tel:117" className={styles.footerDanger}>
              <img src="/assets/footer-bnpb.svg" alt="" width={16.5} height={12.75} />
              Darurat Bencana (BNPB): 117
            </a>
            <a href="tel:119" className={styles.footerDanger}>
              <img src="/assets/footer-kemenkes.svg" alt="" width={12.975} height={13.5} />
              Kedaruratan Medis (Kemenkes): 119
            </a>
            <a href="mailto:kontak@geosurveillance.go.id" className={styles.footerMail}>
              <img src="/assets/footer-mail.svg" alt="" width={15} height={12} />
              kontak@geosurveillance.go.id
            </a>
          </div>
          <div className={styles.footerCol}>
            <h4>Navigasi Publik</h4>
            <Link href="/" className={styles.footerLink}>
              Beranda Utama
            </Link>
            <Link href="/peta?kategori=penyakit" className={styles.footerLink}>
              Peta Sebaran Spasial
            </Link>
            <Link href="/peta?kategori=bencana" className={styles.footerLink}>
              Statistik &amp; Tren Wilayah
            </Link>
            <Link href="/#panduan-publik" className={styles.footerLink}>
              Protokol Tanggap Darurat
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
