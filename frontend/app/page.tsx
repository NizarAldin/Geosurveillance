/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import styles from "./page.module.css";

const steps = [
  {
    number: "01",
    icon: "/assets/icon-step-1.svg",
    iconSize: { width: 20, height: 19.167 },
    title: "Agregasi Multisektor",
    description:
      "Konsolidasi otomatis data rekam medis epidemiologi Kemenkes, curah hujan BMKG, status darurat BNPB, dan laporan vektor lapang oleh kader Puskesmas.",
    tone: "green",
  },
  {
    number: "02",
    icon: "/assets/icon-step-2.svg",
    iconSize: { width: 16.667, height: 16.667 },
    title: "Analisis Buffer Spasial",
    description:
      "Algoritma pemodelan spasial menghitung radius terbang vektor nyamuk, aliran limpasan banjir DAS, dan memetakan populasi rentan dalam radius bahaya.",
    tone: "blue",
  },
  {
    number: "03",
    icon: "/assets/icon-step-3.svg",
    iconSize: { width: 13.333, height: 16.667 },
    title: "Aksi & Mitigasi Presisi",
    description:
      "Diseminasi notifikasi darurat kepada dinas terkait, rekomendasi fogging terarah, logistik faskes rujukan, serta informasi terbuka untuk masyarakat umum.",
    tone: "green",
  },
] as const;

const guides = [
  {
    number: "1",
    title: "Pilih Wilayah Anda",
    description:
      "Gunakan kotak pencarian atau peta interaktif untuk menyorot provinsi, kota, atau kecamatan domisili keluarga Anda.",
    className: styles.guideCardOne,
  },
  {
    number: "2",
    title: "Cek Kode Warna Indikator",
    description:
      "Identifikasi status risiko: Titik Merah (Tinggi > 200 kasus), Oranye (Sedang 51–199 kasus), dan Kuning (Rendah < 50 kasus).",
    className: styles.guideCardTwo,
  },
  {
    number: "3",
    title: "Ikuti Rekomendasi Cepat",
    description:
      "Dapatkan petunjuk mitigasi resmi dari BPBD dan faskes terdekat jika wilayah Anda masuk dalam zona peringatan aktif.",
    className: styles.guideCardThree,
  },
];

export default function LandingPage() {
  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <a href="#" className={styles.logo} aria-label="GeoSurveillance">
          <span className={styles.logoMark}>
            <img src="/assets/logo.svg" alt="" width={36} height={36} />
          </span>
          <span className={styles.logoText}>GeoSurveillance</span>
        </a>
      </header>

      <main className={styles.main}>
        {/* Hero */}
        <section className={styles.hero}>
          <div className={styles.heroFlareTop} aria-hidden="true" />
          <div className={styles.heroFlareLeft} aria-hidden="true" />

          <div className={styles.heroText}>
            <h1 className={styles.heroTitle}>
              <span className={styles.heroTitleSmall}>Selamat Datang di</span>
              <span className={styles.heroTitleLarge}>GEOSURVAILLANCE</span>
            </h1>
            <p className={styles.heroDescription}>
              Platform geospasial real-time yang memadukan data transmisi
              zoonosis, vektor penyakit menular, dan potensi bencana di
              Indonesia.
            </p>
          </div>

          <div className={styles.mapCanvas}>
            <div className={styles.mapFrame}>
              <div className={styles.mapClip}>
                <div className={styles.topographic}>
                  <div className={styles.topographicInner}>
                    <img
                      className={styles.topographicImage}
                      src="/assets/topographic-base.png"
                      alt=""
                    />
                  </div>
                </div>
                <img
                  className={styles.mapFrameImage}
                  src="/assets/map-frame.svg"
                  alt=""
                />
                <div className={`${styles.pin} ${styles.pinRed}`}>
                  <span className={styles.pinHalo} />
                  <span className={styles.pinDot} />
                </div>
                <div className={`${styles.pin} ${styles.pinBlue}`}>
                  <span className={styles.pinHalo} />
                  <span className={styles.pinDot} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className={styles.howSection}>
          <div className={styles.howInner}>
            <div className={styles.howHeading}>
              <h2 className={styles.howTitle}>Bagaimana GeoSurveillance Bekerja</h2>
              <p className={styles.howSubtitle}>
                Mengubah miliaran data mentah lapangan menjadi keputusan taktis
                mitigasi dalam hitungan detik.
              </p>
            </div>
            <div className={styles.stepGrid}>
              {steps.map((step) => (
                <article key={step.number} className={styles.stepCard}>
                  <div className={styles.stepTop}>
                    <span
                      className={`${styles.stepNumber} ${
                        step.tone === "blue"
                          ? styles.stepNumberBlue
                          : styles.stepNumberGreen
                      }`}
                    >
                      {step.number}
                    </span>
                    <span
                      className={`${styles.stepIcon} ${
                        step.tone === "blue"
                          ? styles.stepIconBlue
                          : styles.stepIconGreen
                      }`}
                    >
                      <img
                        src={step.icon}
                        alt=""
                        width={step.iconSize.width}
                        height={step.iconSize.height}
                      />
                    </span>
                  </div>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepDescription}>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Public guide */}
        <section className={styles.guideSection}>
          <div className={styles.guideInner}>
            <div className={styles.guideHeading}>
              <h2 className={styles.guideTitle}>Panduan Akses & Tindakan Publik</h2>
              <p className={styles.guideSubtitle}>
                Tiga langkah mudah memahami data spasial kewaspadaan mandiri
                warga masyarakat.
              </p>
            </div>

            <div className={styles.guideGrid}>
              {guides.map((guide) => (
                <article
                  key={guide.number}
                  className={`${styles.guideCard} ${guide.className}`}
                >
                  <span className={styles.guideNumber}>{guide.number}</span>
                  <h3 className={styles.guideCardTitle}>{guide.title}</h3>
                  <p className={styles.guideCardText}>{guide.description}</p>
                </article>
              ))}
            </div>

            <div className={styles.helpBox}>
              <div className={styles.helpInfo}>
                <div>
                  <h3 className={styles.helpTitle}>
                    Perlu Bantuan atau Ingin Melaporkan Kasus?
                  </h3>
                  <p className={styles.helpText}>
                    Akses saluran siaga 24 jam penanggulangan darurat
                    terintegrasi nasional.
                  </p>
                </div>
                <img
                  src="/assets/icon-phone.svg"
                  alt=""
                  width={26.667}
                  height={24}
                />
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

        {/* CTA */}
        <section className={styles.cta}>
          <div className={styles.ctaCard}>
            <div className={styles.ctaGlow} aria-hidden="true" />
            <div className={styles.ctaContent}>
              <div className={styles.ctaText}>
                <span className={styles.ctaBadge}>
                  <img
                    src="/assets/icon-badge.svg"
                    alt=""
                    width={13.333}
                    height={13.333}
                  />
                  <span>INFRASTRUKTUR DATA TERBUKA</span>
                </span>
                <h2 className={styles.ctaTitle}>
                  Mulai Pantau Wilayah Anda
                  <br />
                  Sekarang
                </h2>
                <p className={styles.ctaDescription}>
                  Akses peta spasial terbuka gratis untuk seluruh masyarakat,
                  relawan lapangan, akademisi, dan institusi riset tanpa
                  birokrasi rumit.
                </p>
              </div>
              <div className={styles.ctaActions}>
                <Link href="/peta" className={styles.ctaPrimary}>
                  <img
                    src="/assets/icon-map.svg"
                    alt=""
                    width={13.5}
                    height={13.5}
                  />
                  <span>Buka Peta Interaktif</span>
                </Link>
                <Link href="/login" className={styles.ctaSecondary}>
                  <span>Masuk / Bikin Proyek</span>
                  <img
                    src="/assets/icon-arrow.svg"
                    alt=""
                    width={10}
                    height={10}
                  />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
