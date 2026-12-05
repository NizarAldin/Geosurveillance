"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StatusProject } from "../../lib/types";
import { deleteProjectAction, publishProjectAction, unpublishProjectAction } from "./actions";
import styles from "./project.module.css";

type Props = {
  projectId: number;
  projectName: string;
  status: StatusProject;
};

export default function ProjectCardMenu({ projectId, projectName, status }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  function handleDeactivate() {
    setOpen(false);
    startTransition(async () => {
      if (status === "terbit") {
        await unpublishProjectAction(projectId);
      } else {
        await publishProjectAction(projectId);
      }
      router.refresh();
    });
  }

  function handleDelete() {
    setOpen(false);
    if (!window.confirm(`Hapus proyek "${projectName}"? Data titik kasus di dalamnya juga akan dihapus.`)) {
      return;
    }
    startTransition(async () => {
      await deleteProjectAction(projectId);
      router.refresh();
    });
  }

  return (
    <div ref={wrapRef} className={styles.menuWrap}>
      <button
        type="button"
        className={styles.more}
        aria-label="Opsi proyek"
        aria-expanded={open}
        disabled={isPending}
        onClick={() => setOpen((prev) => !prev)}
      >
        <img src="/assets/project-more.svg" alt="" width={16} height={16} />
      </button>

      {open ? (
        <div className={styles.menuDropdown} role="menu">
          <button
            type="button"
            role="menuitem"
            className={styles.menuItemDeactivate}
            disabled={isPending}
            onClick={handleDeactivate}
          >
            {status === "terbit" ? "Nonaktifkan Proyek" : "Aktifkan Proyek"}
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.menuItemDelete}
            disabled={isPending}
            onClick={handleDelete}
          >
            Hapus Proyek
          </button>
        </div>
      ) : null}
    </div>
  );
}
