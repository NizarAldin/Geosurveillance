/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { getBerandaPublik } from "../../lib/api/beranda";
import { query } from "../../lib/api/http";
import { getPetaHasil, getPetaTitik } from "../../lib/api/peta";
import { getOwnerDashboard } from "../../lib/api/projects";
import { angka, waktuRelatif } from "../../lib/format";
import { requireSession } from "../../lib/session";
import type { BerandaKategori, Kategori } from "../../lib/types";
import DashboardMap from "./DashboardMap";
import styles from "./dashboard.module.css";

export const metadata: Metadata = {
  title: "Dashboard Owner | GeoSurveillance",
};

const FOLDER_COLORS = ["#3b82f6", "#6366f1", "#a855f7", "#0ea5e9", "#14b8a6"];
const AVATAR_COLORS = ["#a3e635", "#84cc16"];

const KATEGORI_TAMPILAN: Record<
  Kategori,
  { tag: string; tagBg: string; tagColor: string; icon: { src: string; width: number; height: number } }
> = {
  bencana: {
    tag: "Bencana Alam",
    tagBg: "#ffddb8",
    tagColor: "#7b4d00",
    icon: { src: "/assets/dash-icon-layer.svg", width: 12, height: 12.7 },
  },
  penyakit: {
    tag: "Surveilans Penyakit",
    tagBg: "#ffdad6",
    tagColor: "#ba1a1a",
    icon: { src: "/assets/dash-icon-pin.svg", width: 9.333, height: 13.333 },
  },
};

const guides = [
  {
    number: "1",
    title: "Pilih Wilayah Anda",
    text: "Gunakan kotak pencarian atau peta interaktif untuk menyorot provinsi, kota, atau kecamatan domisili keluarga Anda.",
    cls: styles.guideCardOne,
  },
  {
    number: "2",
    title: "Cek Kode Warna Indikator",
    text: "Identifikasi status risiko: Titik Merah (Waspada Tinggi / Kedaruratan) dan Hijau (Rendah / Terkendali).",
    cls: styles.guideCardTwo,
  },
  {
    number: "3",
    title: "Ikuti Rekomendasi Cepat",
    text: "Dapatkan petunjuk mitigasi resmi dari BPBD dan faskes terdekat jika wilayah Anda masuk dalam zona peringatan aktif.",
    cls: styles.guideCardThree,
  },
];

const kosong = (kategori: Kategori): BerandaKategori => ({
  kategori,
  jumlah_project: 0,
  jumlah_titik: 0,
  titik_waspada_tinggi: 0,
});

export default async function DashboardPage() {
  const session = await requireSession("/dashboard");

  const [publik, milikSaya, petaPenyakit, petaBencana, tertinggi] = await Promise.all([
    getBerandaPublik(),
    getOwnerDashboard(session.token),
    getPetaTitik({ kategori: "penyakit" }),
    getPetaTitik({ kategori: "bencana" }),
    getPetaHasil({}, 1, 4, "tinggi"),
  ]);

  const penyakit = publik.kategori.find((k) => k.kategori === "penyakit") ?? kosong("penyakit");
  const bencana = publik.kategori.find((k) => k.kategori === "bencana") ?? kosong("bencana");

  const totalTerbit = milikSaya.projects.filter((p) => p.status === "terbit").length;
  const totalDraft = milikSaya.projects.filter((p) => p.status === "draft").length;
  const totalKasusSemua = milikSaya.projects.reduce((acc, p) => acc + p.total_kasus, 0);
  const totalTitikOwner = milikSaya.projects.reduce((acc, p) => acc + p.jumlah_titik, 0);
  const persenAman = publik.total_terpantau
    ? Math.round((publik.wilayah_status_aman / publik.total_terpantau) * 100)
    : 0;

  const stats = [
    {
      label: "Total Proyek Admin",
      value: angka(milikSaya.total_project),
      valueColor: "#0b1c30",
      caption: `${angka(totalTerbit)} Terbit · ${angka(totalDraft)} Draft`,
      icon: { src: "/assets/stat-icon-total.svg", width: 31, height: 31 },
      footIcon: { src: "/assets/stat-foot-check.svg", width: 11.667, height: 11.667 },
      footText: `${angka(totalTitikOwner)} titik · ${angka(totalKasusSemua)} total kasus`,
      footColor: "#00652c",
    },
    {
      label: "Titik Waspada Tinggi",
      value: angka(publik.titik_waspada_tinggi),
      valueColor: "#bb0112",
      caption: "Titik terbit berstatus Merah",
      icon: { src: "/assets/stat-icon-alert.svg", width: 34.333, height: 31.833 },
      footIcon: { src: "/assets/stat-foot-trend.svg", width: 11.667, height: 7 },
      footText: "Membutuhkan respon segera",
      footColor: "#ba1a1a",
    },
    {
      label: "Area Siaga Bencana",
      value: angka(publik.area_siaga_bencana),
      valueColor: "#7b4d00",
      caption: "Proyek bencana yang terbit",
      icon: { src: "/assets/stat-icon-siaga.svg", width: 32.667, height: 34.333 },
      footIcon: { src: "/assets/stat-foot-shield.svg", width: 11.667, height: 11.696 },
      footText: `${angka(bencana.titik_waspada_tinggi)} titik waspada tinggi`,
      footColor: "#7b4d00",
    },
    {
      label: "Wilayah Status Aman",
      value: angka(publik.wilayah_status_aman),
      valueColor: "#00652c",
      caption: "Zona Hijau Terkendali",
      icon: { src: "/assets/stat-icon-aman.svg", width: 34.333, height: 33.5 },
      footIcon: { src: "/assets/stat-foot-ok.svg", width: 9.508, height: 7.015 },
      footText: `${persenAman}% dari ${angka(publik.total_terpantau)} titik terpantau`,
      footColor: "#00652c",
    },
  ];

  // "Aktifitas Terakhir": all owner/admin projects, most recently changed first.
  const waktuUbah = (p: { data_diperbarui_pada: string | null; created_at: string }) =>
    p.data_diperbarui_pada ?? p.created_at;
  const sortedProjects = [...milikSaya.projects].sort(
    (a, b) => new Date(waktuUbah(b)).getTime() - new Date(waktuUbah(a)).getTime(),
  );
  const activities = sortedProjects.slice(0, 5);
  const featuredProjects = sortedProjects.slice(0, 4);

  // Insight Wilayah calculations (from real DB data)
  const topProject =
    [...milikSaya.projects].sort((a, b) => b.total_kasus - a.total_kasus)[0] ?? null;
  const insightWilayah =
    [topProject?.kabupaten, topProject?.provinsi].filter(Boolean).join(", ") || "Seluruh Indonesia";
  const insightIndikator =
    topProject?.jenis ??
    (topProject?.kategori === "bencana" ? "Bencana Alam" : "Surveilans Penyakit");
  const insightPeriode = topProject
    ? waktuRelatif(topProject.data_diperbarui_pada ?? topProject.created_at)
    : "-";
  const insightTotalLaporan = topProject?.total_kasus ?? totalKasusSemua;
  const insightSatuan = topProject?.kategori === "bencana" ? "kejadian" : "kasus";

  const chartPoints = [...petaPenyakit.titik, ...petaBencana.titik]
    .sort((a, b) => b.jumlah_kasus - a.jumlah_kasus)
    .slice(0, 4);
  const maxChartVal = chartPoints[0]?.jumlah_kasus || 1;
  const chartSum = chartPoints.reduce((acc, t) => acc + t.jumlah_kasus, 0);

  const top3Laporan = tertinggi.items.slice(0, 3);
  const maxTop3Val = top3Laporan[0]?.total_kasus || 1;
  const top3Sum = top3Laporan.reduce((acc, t) => acc + t.total_kasus, 0);

  return (
    <div className={styles.page}>
      {/* Hero */}
      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>
          Dashboard Owner <span className={styles.heroAccent}>GeoSurveillance</span>
        </h1>
        <p className={styles.heroSubtitle}>
          Kelola Proyek Pemetaan Penyakit &amp; Potensi Bencana Secara Real-Time
        </p>
        <p className={styles.heroText}>
          Selamat datang, <strong>{milikSaya.username ?? session.username}</strong>. Tambah proyek baru,
          unggah dataset wilayah, jalankan pemodelan penyebaran, dan terbitkan ke peta publik untuk warga.
        </p>
        <div className={styles.heroActions}>
          <Link href="/project/new" className={styles.createButton}>
            <span className={styles.plus} aria-hidden="true">
              +
            </span>
            <span>Buat Proyek Baru</span>
          </Link>
          <Link href="/project" className={styles.joinButton}>
            <img src="/assets/icon-people.svg" alt="" width={24} height={24} />
            <span>Kelola Proyek ({angka(milikSaya.total_project)})</span>
          </Link>
        </div>
      </section>

      {/* Stat cards */}
      <section className={styles.stats}>
        {stats.map((stat) => (
          <article key={stat.label} className={styles.statCard}>
            <div className={styles.statHead}>
              <span className={styles.statLabel}>{stat.label}</span>
              <img src={stat.icon.src} alt="" width={stat.icon.width} height={stat.icon.height} />
            </div>
            <p className={styles.statValue} style={{ color: stat.valueColor }}>
              {stat.value}
            </p>
            <p className={styles.statCaption}>{stat.caption}</p>
            <div className={styles.statFoot} style={{ color: stat.footColor }}>
              <img src={stat.footIcon.src} alt="" width={stat.footIcon.width} height={stat.footIcon.height} />
              <span>{stat.footText}</span>
            </div>
          </article>
        ))}
      </section>

      {/* Mapbox Map (separated Penyakit vs Bencana) + Owner widgets */}
      <section className={styles.mapSection}>
        <div className={styles.mapBox}>
          <DashboardMap
            penyakit={{ titik: petaPenyakit.titik, projects: petaPenyakit.projects }}
            bencana={{ titik: petaBencana.titik, projects: petaBencana.projects }}
          />
        </div>

        <div className={styles.widgets}>
          <div className={styles.widget}>
            <div className={styles.widgetHead}>
              <h3 className={styles.widgetTitle}>Proyek Terbaru</h3>
              <Link href="/project" className={styles.widgetMore}>
                Semua →
              </Link>
            </div>
            {activities.length === 0 ? (
              <p className={styles.listMeta}>Belum ada proyek.</p>
            ) : (
              <ul className={styles.list}>
                {activities.map((item, index) => (
                  <li key={item.id} className={styles.listItem}>
                    <Link href={`/project/${item.id}`} className={styles.listLink}>
                      <span className={styles.listName}>
                        <span style={{ color: FOLDER_COLORS[index % FOLDER_COLORS.length] }} aria-hidden="true">
                          📁
                        </span>
                        <span className={index === 0 ? styles.listNameStrong : undefined}>{item.nama}</span>
                      </span>
                      <span className={styles.listMeta}>
                        <span className={item.status === "terbit" ? styles.pillPublished : styles.pillDraft}>
                          {item.status === "terbit" ? "Terbit" : "Draft"}
                        </span>{" "}
                        {waktuRelatif(waktuUbah(item))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={styles.widget}>
            <div className={styles.widgetHead}>
              <h3 className={styles.widgetTitle}>Titik Waspada Tertinggi</h3>
              <Link href="/peta?kategori=penyakit&tingkat=tinggi" className={styles.widgetMore}>
                Peta →
              </Link>
            </div>
            {tertinggi.items.length === 0 ? (
              <p className={styles.listMeta}>Belum ada titik berstatus Tinggi.</p>
            ) : (
              <ul className={styles.list}>
                {tertinggi.items.map((titik, index) => (
                  <li key={titik.id} className={styles.listItem}>
                    <Link
                      href={`/peta${query({ kategori: titik.kategori ?? "penyakit", aksi: titik.id })}`}
                      className={styles.listLink}
                    >
                      <span className={styles.listName}>
                        <span
                          className={styles.avatar}
                          style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
                        >
                          {titik.wilayah.slice(0, 2).toUpperCase()}
                        </span>
                        <span className={styles.email}>
                          {titik.wilayah}
                          {titik.kabupaten_kota ? `, ${titik.kabupaten_kota}` : ""}
                        </span>
                      </span>
                      <span className={styles.listMeta}>
                        {angka(titik.total_kasus)} {titik.satuan}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Insight Wilayah */}
      <section className={styles.insightSection}>
        <div className={styles.insightHeader}>
          <div>
            <h2 className={styles.insightTitle}>Insight Wilayah</h2>
            <p className={styles.insightSubtitle}>
              Lihat perubahan spesifik di wilayah yang perlu diperhatikan
            </p>
          </div>
          <Link href="/peta?kategori=penyakit" className={styles.widgetMore}>
            Buka Peta Lengkap →
          </Link>
        </div>

        <div className={styles.insightMetaBar}>
          <div className={styles.insightMetaCell}>
            <span className={styles.insightMetaLabel}>Wilayah</span>
            <span className={styles.insightMetaValue}>{insightWilayah}</span>
          </div>
          <div className={styles.insightMetaCell}>
            <span className={styles.insightMetaLabel}>Indikator</span>
            <span className={styles.insightMetaValue}>{insightIndikator}</span>
          </div>
          <div className={styles.insightMetaCell}>
            <span className={styles.insightMetaLabel}>Periode</span>
            <span className={styles.insightMetaValue}>{insightPeriode}</span>
          </div>
          <div className={styles.insightMetaCell}>
            <span className={styles.insightMetaLabel}>Total Laporan</span>
            <span className={styles.insightMetaValue}>
              {angka(insightTotalLaporan)} {insightSatuan}
            </span>
          </div>
        </div>

        <div className={styles.insightTwoCol}>
          <article className={styles.insightCard}>
            <div>
              <h3 className={styles.insightCardTitle}>Tren kasus {insightIndikator}</h3>
              <p className={styles.insightCardSub}>
                Empat titik laporan tertinggi di {insightWilayah}
              </p>
            </div>

            {chartPoints.length === 0 ? (
              <p className={styles.listMeta}>Belum ada data titik terbit.</p>
            ) : (
              <div className={styles.barChart}>
                {chartPoints.map((pt, idx) => {
                  const pct = Math.max(12, Math.round((pt.jumlah_kasus / maxChartVal) * 100));
                  return (
                    <div key={pt.id} className={styles.barCol}>
                      <span className={styles.barNum}>{angka(pt.jumlah_kasus)}</span>
                      <div
                        className={`${styles.barPill} ${idx === 0 ? styles.barPillPeak : ""}`}
                        style={{ height: `${pct}%` }}
                        title={`${pt.wilayah}: ${pt.jumlah_kasus}`}
                      />
                      <span className={styles.barLabel} title={pt.wilayah}>
                        {pt.wilayah}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <p className={styles.insightFoot}>
              Total 4 titik teratas: {angka(chartSum)} laporan
            </p>
          </article>

          <article className={styles.insightCard}>
            <div>
              <h3 className={styles.insightCardTitle}>Laporan terbanyak</h3>
              <p className={styles.insightCardSub}>
                Tiga wilayah dengan laporan tertinggi
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {top3Laporan.length === 0 ? (
                <p className={styles.listMeta}>Belum ada laporan berstatus tinggi.</p>
              ) : (
                top3Laporan.map((item) => (
                  <div key={item.id} className={styles.insightBarRow}>
                    <div className={styles.insightBarLabel}>
                      <span>{item.wilayah}</span>
                      <span>
                        {angka(item.total_kasus)} {item.satuan}
                      </span>
                    </div>
                    <div className={styles.insightBarTrack}>
                      <div
                        className={styles.insightBarFill}
                        style={{
                          width: `${Math.max(8, Math.round((item.total_kasus / maxTop3Val) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <p className={styles.insightFoot}>
              {angka(top3Sum)} dari {angka(totalKasusSemua)} laporan berasal dari tiga wilayah ini
            </p>
          </article>
        </div>
      </section>

      {/* Monitoring categories */}
      <section className={styles.categories}>
        <div className={styles.categoriesHead}>
          <div className={styles.badge}>
            <img src="/assets/section-icon.svg" alt="" width={15} height={15} />
            <h2 className={styles.badgeTitle}>Kategori Pemantauan</h2>
          </div>
          <Link href="/peta?kategori=penyakit" className={styles.moreButton}>
            <span>Buka Peta Publik</span>
            <img src="/assets/icon-navigate-next.svg" alt="" width={24} height={24} />
          </Link>
        </div>

        <div className={styles.categoryGrid}>
          <Link href="/peta?kategori=penyakit" className={styles.categoryCard}>
            <div className={styles.categoryTop}>
              <span className={styles.categoryIcon} style={{ background: "#dce9ff" }}>
                <img src="/assets/cat-icon-disease.svg" alt="" width={23.333} height={23.333} />
              </span>
              <div>
                <h3 className={styles.categoryTitle}>Peta Persebaran Penyakit Menular</h3>
                <p className={styles.categoryText}>
                  Surveilans epidemiologis DBD, ISPA, Malaria, Campak &amp; Zoonosis
                </p>
              </div>
            </div>
            <div className={styles.bars}>
              <span className={styles.bar} />
              <span className={styles.bar} style={{ width: "88%" }} />
            </div>
            <div className={styles.strip}>
              <span className={styles.stripText}>
                {angka(penyakit.jumlah_project)} Proyek Terbit · Titik Terpantau:
              </span>
              <span className={styles.stripValue} style={{ color: "#bb0112" }}>
                {angka(penyakit.jumlah_titik)} Titik · {angka(penyakit.titik_waspada_tinggi)} Waspada Tinggi
              </span>
            </div>
          </Link>

          <Link href="/peta?kategori=bencana" className={styles.categoryCard}>
            <div className={styles.categoryTop}>
              <span className={styles.categoryIcon} style={{ background: "#ffddb8" }}>
                <img src="/assets/cat-icon-disaster.svg" alt="" width={23.333} height={21} />
              </span>
              <div>
                <h3 className={styles.categoryTitle}>Peta Persebaran Bencana Alam</h3>
                <p className={styles.categoryText}>
                  Pemantauan banjir, tanah longsor, gempa bumi &amp; karhutla
                </p>
              </div>
            </div>
            <div className={styles.bars}>
              <span className={styles.bar} />
              <span className={styles.bar} style={{ width: "92%" }} />
            </div>
            <div className={styles.strip}>
              <span className={styles.stripText}>
                {angka(bencana.jumlah_project)} Proyek Terbit · Titik Terpantau:
              </span>
              <span className={styles.stripValue} style={{ color: "#7b4d00" }}>
                {angka(bencana.jumlah_titik)} Titik · {angka(bencana.titik_waspada_tinggi)} Waspada Tinggi
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Owner projects list (real DB rows including drafts & published) */}
      <section className={styles.maps}>
        {featuredProjects.length === 0 ? <p className={styles.listMeta}>Belum ada proyek di database.</p> : null}
        {featuredProjects.map((project) => {
          const tampilan = project.kategori ? KATEGORI_TAMPILAN[project.kategori] : KATEGORI_TAMPILAN.penyakit;
          const lokasi = [project.kabupaten, project.provinsi].filter(Boolean).join(", ");
          return (
            <article key={project.id} className={styles.mapCard}>
              <div className={styles.mapCardBody}>
                <div className={styles.mapImage}>
                  <div className={styles.mapOverlay}>
                    <span className={styles.mapPill}>
                      <img
                        src={tampilan.icon.src}
                        alt=""
                        width={tampilan.icon.width}
                        height={tampilan.icon.height}
                      />
                      <span>{project.jenis ?? tampilan.tag}</span>
                    </span>
                  </div>
                </div>
                <div className={styles.mapMeta}>
                  <span
                    className={styles.mapTag}
                    style={{ background: tampilan.tagBg, color: tampilan.tagColor }}
                  >
                    {tampilan.tag}
                  </span>
                  <span className={project.status === "terbit" ? styles.pillPublished : styles.pillDraft}>
                    {project.status === "terbit" ? "Terbit" : "Draft"}
                  </span>
                  <span className={styles.mapUpdate}>
                    • Update {waktuRelatif(project.data_diperbarui_pada ?? project.created_at)}
                  </span>
                </div>
                <h3 className={styles.mapTitle}>{project.nama}</h3>
                <p className={styles.mapText}>
                  {project.deskripsi ?? (lokasi || "Belum ada deskripsi")}
                  {project.deskripsi && lokasi ? ` (${lokasi})` : ""}
                </p>
                <div className={styles.strip} style={{ paddingTop: 12 }}>
                  <span className={styles.stripText}>
                    {angka(project.jumlah_titik)} titik · {angka(project.total_kasus)}{" "}
                    {project.kategori === "bencana" ? "kejadian" : "kasus"}
                  </span>
                  <span className={styles.stripValue} style={{ color: "#bb0112" }}>
                    {angka(project.jumlah_merah)} Waspada Tinggi
                  </span>
                </div>
              </div>
              <div className={styles.mapFoot}>
                <span>Admin: {project.owner_username ?? "-"}</span>
                <div className={styles.cardLinks}>
                  <Link href={`/project/${project.id}`} className={styles.mapLinkSecondary}>
                    Kelola
                  </Link>
                  {project.status === "terbit" ? (
                    <Link
                      href={`/peta${query({
                        kategori: project.kategori ?? "penyakit",
                        provinsi: project.provinsi,
                        kabupaten: project.kabupaten,
                      })}`}
                      className={styles.mapLink}
                    >
                      Detail Peta →
                    </Link>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Public guide */}
      <section className={styles.guide}>
        <div className={styles.guideInner}>
          <div className={styles.guideHeading}>
            <h2 className={styles.guideTitle}>Panduan Akses &amp; Tindakan Publik</h2>
            <p className={styles.guideSubtitle}>
              Tiga langkah mudah memahami data spasial kewaspadaan mandiri warga masyarakat.
            </p>
          </div>

          <div className={styles.guideGrid}>
            {guides.map((guide) => (
              <article key={guide.number} className={`${styles.guideCard} ${guide.cls}`}>
                <span className={styles.guideNumber}>{guide.number}</span>
                <h3 className={styles.guideCardTitle}>{guide.title}</h3>
                <p className={styles.guideCardText}>{guide.text}</p>
              </article>
            ))}
          </div>

          <div className={styles.helpBox}>
            <div className={styles.helpInfo}>
              <div>
                <h3 className={styles.helpTitle}>Perlu Bantuan atau Ingin Melaporkan Kasus?</h3>
                <p className={styles.helpText}>
                  Akses saluran siaga 24 jam penanggulangan darurat terintegrasi nasional.
                </p>
              </div>
              <img src="/assets/icon-phone.svg" alt="" width={26.667} height={24} />
            </div>
            <div className={styles.helpLinks}>
              <a href="tel:117" className={styles.helpLink}>
                BNPB 117
              </a>
              <a href="tel:119" className={styles.helpLink}>
                Kemenkes 119
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
