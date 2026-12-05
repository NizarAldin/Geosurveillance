"use client";

import { useMemo, useState } from "react";
import { angka, waktuRelatif } from "../../lib/format";
import type { Kategori, PetaTitik, ProjectRingkas } from "../../lib/types";
import styles from "./dashboard.module.css";

type Props = {
  projects: ProjectRingkas[];
  titik: PetaTitik[];
};

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function InsightWilayahClient({ projects, titik }: Props) {
  const [provinsi, setProvinsi] = useState("");
  const [indikator, setIndikator] = useState<"" | Kategori>("");

  const provinsiOptions = useMemo(
    () =>
      Array.from(
        new Set(
          projects
            .map((p) => p.provinsi?.trim())
            .filter((val): val is string => Boolean(val)),
        ),
      ).sort((a, b) => a.localeCompare(b, "id")),
    [projects],
  );

  const ready = Boolean(provinsi && indikator);

  const matchingProjects = useMemo(() => {
    if (!ready) return [];
    return projects.filter(
      (p) =>
        p.provinsi?.trim().toLowerCase() === provinsi.toLowerCase() &&
        p.kategori === indikator,
    );
  }, [projects, provinsi, indikator, ready]);

  const totalLaporan = useMemo(
    () => matchingProjects.reduce((sum, p) => sum + p.total_kasus, 0),
    [matchingProjects],
  );

  const periodeText = useMemo(() => {
    if (!ready) return "Pilih Provinsi & Indikator";
    if (matchingProjects.length === 0) return "Tidak ada proyek";
    const timestamps = matchingProjects.flatMap((p) => [
      new Date(p.created_at).getTime(),
      new Date(p.data_diperbarui_pada ?? p.created_at).getTime(),
    ]);
    const minTs = Math.min(...timestamps);
    const maxTs = Math.max(...timestamps);
    const minStr = dateFmt.format(new Date(minTs));
    const maxStr = dateFmt.format(new Date(maxTs));
    if (minStr === maxStr) {
      const latestIso = matchingProjects
        .map((p) => p.data_diperbarui_pada ?? p.created_at)
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];
      return `${minStr} (${waktuRelatif(latestIso)})`;
    }
    return `${minStr} – ${maxStr}`;
  }, [ready, matchingProjects]);

  const topProjects = useMemo(
    () =>
      [...matchingProjects]
        .sort((a, b) => b.total_kasus - a.total_kasus)
        .slice(0, 4),
    [matchingProjects],
  );
  const maxProjectVal = topProjects[0]?.total_kasus || 1;
  const topProjectsSum = topProjects.reduce((sum, p) => sum + p.total_kasus, 0);

  const topDesa = useMemo(() => {
    const matchingProjectIds = new Set(matchingProjects.map((p) => p.id));
    const map = new Map<string, number>();
    for (const t of titik) {
      const sameProv = t.provinsi?.trim().toLowerCase() === provinsi.toLowerCase();
      if (t.kategori === indikator && (matchingProjectIds.has(t.project_id) || sameProv)) {
        const key = t.wilayah?.trim();
        if (key) {
          map.set(key, (map.get(key) ?? 0) + t.jumlah_kasus);
        }
      }
    }
    if (map.size === 0) {
      for (const p of matchingProjects) {
        const key = p.kabupaten?.trim() || p.nama;
        map.set(key, (map.get(key) ?? 0) + p.total_kasus);
      }
    }
    return Array.from(map.entries())
      .map(([nama, total]) => ({ nama, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);
  }, [titik, matchingProjects, provinsi, indikator]);
  const maxDesaVal = topDesa[0]?.total || 1;
  const topDesaSum = topDesa.reduce((sum, d) => sum + d.total, 0);

  return (
    <section className={styles.insightSection}>
      <div className={styles.insightHeader}>
        <div>
          <h2 className={styles.insightTitle}>Insight Wilayah</h2>
          <p className={styles.insightSubtitle}>
            Lihat perubahan laporan dan wilayah yang perlu diperhatikan.
          </p>
        </div>
      </div>

      <div className={styles.insightMetaBar}>
        <label className={styles.insightMetaCell}>
          <span className={styles.insightMetaLabel}>Wilayah (Provinsi) *</span>
          <select
            className={styles.insightSelect}
            value={provinsi}
            onChange={(e) => setProvinsi(e.target.value)}
            aria-label="Pilih Provinsi"
          >
            <option value="">Pilih Provinsi...</option>
            {provinsiOptions.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.insightMetaCell}>
          <span className={styles.insightMetaLabel}>Indikator *</span>
          <select
            className={styles.insightSelect}
            value={indikator}
            onChange={(e) => setIndikator(e.target.value as "" | Kategori)}
            aria-label="Pilih Indikator"
          >
            <option value="">Pilih Indikator...</option>
            <option value="penyakit">Penyakit</option>
            <option value="bencana">Bencana</option>
          </select>
        </label>

        <div className={styles.insightMetaCell}>
          <span className={styles.insightMetaLabel}>Periode</span>
          <span className={styles.insightMetaValue}>{periodeText}</span>
        </div>

        <div className={styles.insightMetaCell}>
          <span className={styles.insightMetaLabel}>Total Laporan</span>
          <span
            className={styles.insightMetaValue}
            style={{ color: "#13653f", fontWeight: 700 }}
          >
            {ready ? `${angka(totalLaporan)} laporan` : "-"}
          </span>
        </div>
      </div>

      <div className={styles.insightTwoCol}>
        <article className={styles.insightCard}>
          <div className={styles.insightCardHead}>
            <h3 className={styles.insightCardTitle}>
              {ready ? `Tren Kasus di ${provinsi}` : "Tren Kasus di Wilayah"}
            </h3>
            <p className={styles.insightCardSub}>
              {ready
                ? `Proyek terdepan (${indikator === "bencana" ? "Bencana" : "Penyakit"}) berdasarkan jumlah laporan di ${provinsi}`
                : "Pilih Provinsi dan Indikator di atas untuk menampilkan tren proyek."}
            </p>
          </div>

          {!ready ? (
            <p className={styles.listMeta}>
              Silakan pilih <strong>Provinsi</strong> dan <strong>Indikator</strong> terlebih dahulu.
            </p>
          ) : topProjects.length === 0 ? (
            <p className={styles.listMeta}>
              Belum ada proyek {indikator} untuk provinsi {provinsi}.
            </p>
          ) : (
            <div className={styles.barChart}>
              {topProjects.map((proj, idx) => {
                const pct = Math.max(
                  12,
                  Math.round((proj.total_kasus / maxProjectVal) * 100),
                );
                return (
                  <div key={proj.id} className={styles.barCol}>
                    <span className={styles.barNum}>{angka(proj.total_kasus)}</span>
                    <div
                      className={`${styles.barPill} ${idx === 0 ? styles.barPillPeak : ""}`}
                      style={{ height: `${pct}%` }}
                      title={`${proj.nama}: ${angka(proj.total_kasus)} laporan`}
                    />
                    <span
                      className={`${styles.barLabel} ${idx === 0 ? styles.barLabelPeak : ""}`}
                      title={proj.nama}
                    >
                      {proj.nama}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <p className={styles.insightFoot}>
            {ready
              ? `Total ${topProjects.length} proyek teratas: ${angka(topProjectsSum)} laporan`
              : "Menampilkan maksimal 4 proyek teratas."}
          </p>
        </article>

        <article className={styles.insightCard}>
          <div className={styles.insightCardHead}>
            <h3 className={styles.insightCardTitle}>Laporan terbanyak</h3>
            <p className={styles.insightCardSub}>
              {ready
                ? `Tiga desa dengan laporan terbanyak di ${provinsi}`
                : "Desa dengan laporan tertinggi berdasarkan provinsi terpilih."}
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {!ready ? (
              <p className={styles.listMeta}>
                Silakan pilih <strong>Provinsi</strong> dan <strong>Indikator</strong> terlebih dahulu.
              </p>
            ) : topDesa.length === 0 ? (
              <p className={styles.listMeta}>
                Belum ada laporan desa untuk provinsi {provinsi}.
              </p>
            ) : (
              topDesa.map((item) => (
                <div key={item.nama} className={styles.insightBarRow}>
                  <div className={styles.insightBarLabel}>
                    <span>{item.nama}</span>
                    <span>{angka(item.total)} laporan</span>
                  </div>
                  <div className={styles.insightBarTrack}>
                    <div
                      className={styles.insightBarFill}
                      style={{
                        width: `${Math.max(8, Math.round((item.total / maxDesaVal) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <p className={styles.insightFoot}>
            {ready
              ? `${angka(topDesaSum)} dari ${angka(totalLaporan)} laporan berasal dari ${topDesa.length} desa ini.`
              : "Menampilkan maksimal 3 desa teratas."}
          </p>
        </article>
      </div>
    </section>
  );
}
