/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { listProjects } from "../../lib/api/projects";
import { waktuRelatif } from "../../lib/format";
import { requireSession } from "../../lib/session";
import FilterSelect from "./FilterSelect";
import ProjectCardMenu from "./ProjectCardMenu";
import styles from "./project.module.css";

export const metadata: Metadata = {
  title: "Manajemen Proyek | GeoSurveillance",
};

const statusOptions = [
  { value: "", label: "Semua Proyek" },
  { value: "terbit", label: "Proyek Aktif" },
  { value: "draft", label: "Proyek Nonaktif" },
];

export default async function ProjectListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status = "" } = await searchParams;
  const session = await requireSession("/project");

  const projects = await listProjects(session.token, {
    query: q,
    status: status === "draft" || status === "terbit" ? status : undefined,
  });

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>Manajemen Proyek</h1>
          <p className={styles.subtitle}>
            Pantau dan kelola seluruh pemetaan surveilans spasial penyakit &amp; bencana
          </p>
        </div>

        <form className={styles.toolbar} method="get" role="search">
          <label className={styles.search}>
            <img src="/assets/project-search.svg" alt="" width={16} height={16} />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Cari proyek surveilans..."
            />
          </label>
          <FilterSelect name="status" defaultValue={status} options={statusOptions} />
        </form>
      </div>

      {projects.length === 0 ? (
        <p className={styles.empty}>
          {q || status ? "Tidak ada proyek yang cocok." : "Belum ada proyek."}
        </p>
      ) : (
        <div className={styles.grid}>
          {projects.map((project) => (
            <article key={project.id} className={styles.card}>
              <div>
                <div className={styles.cardHead}>
                  <h2 className={styles.cardTitle}>{project.nama}</h2>
                  <ProjectCardMenu
                    projectId={project.id}
                    projectName={project.nama}
                    status={project.status}
                  />
                </div>

                <div
                  className={styles.thumb}
                  style={{
                    background: project.kategori === "bencana" ? "#ffedd5" : "#d7e8b0",
                  }}
                >
                  <span
                    className={styles.initial}
                    style={{
                      background: project.kategori === "bencana" ? "#c2410c" : "#1e824c",
                    }}
                  >
                    {project.nama.charAt(0).toUpperCase()}
                  </span>
                </div>

                <div className={styles.meta}>
                  <span className={styles.metaDays}>
                    <img src="/assets/project-clock.svg" alt="" width={10.95} height={14} />
                    {waktuRelatif(project.data_diperbarui_pada ?? project.created_at)}
                  </span>
                </div>
              </div>

              <div className={styles.cardActions}>
                <Link href={`/project/${project.id}`} className={styles.open}>
                  Lihat Proyek
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
