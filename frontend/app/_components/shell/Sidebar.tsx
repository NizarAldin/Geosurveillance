"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "../../login/actions";
import styles from "./shell.module.css";

const WIZARD_STEPS = [
  { num: 1, label: "Profil Proyek" },
  { num: 2, label: "Design Lokasi" },
  { num: 3, label: "Design Data" },
  { num: 4, label: "Resume" },
] as const;

const adminItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "/assets/nav-home.svg",
    iconActive: "/assets/nav-home-active.svg",
  },
  {
    label: "Peta",
    href: "/peta",
    icon: "/assets/nav-map.svg",
    iconActive: "/assets/nav-map-active.svg",
  },
  {
    label: "Project",
    href: "/project",
    icon: "/assets/nav-project.svg",
    iconActive: "/assets/nav-project-active.svg",
  },
];

const publicItems = [
  {
    label: "Beranda",
    href: "/",
    icon: "/assets/nav-home.svg",
    iconActive: "/assets/nav-home-active.svg",
  },
  {
    label: "Peta",
    href: "/peta",
    icon: "/assets/nav-map.svg",
    iconActive: "/assets/nav-map-active.svg",
  },
];

export default function Sidebar({ loggedIn }: { loggedIn: boolean }) {
  const pathname = usePathname();
  const isWizard = pathname === "/project/new";
  const items = loggedIn ? adminItems : publicItems;
  const [wizardState, setWizardState] = useState<{
    step: number;
    hasProject: boolean;
    isPending: boolean;
  }>({ step: 1, hasProject: false, isPending: false });

  useEffect(() => {
    if (!isWizard) return;
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<{ step: number; hasProject: boolean; isPending: boolean }>).detail;
      if (detail) setWizardState(detail);
    };
    window.addEventListener("geosurv:wizard-state", onState);
    window.dispatchEvent(new CustomEvent("geosurv:wizard-sync"));
    return () => window.removeEventListener("geosurv:wizard-state", onState);
  }, [isWizard]);

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarTop}>
        <Link href="/" className={styles.brand} aria-label="GeoSurveillance">
          <span className={styles.brandMark}>
            <img src="/assets/logo.svg" alt="" width={36} height={36} />
          </span>
          <span className={styles.brandText}>GeoSurveillance</span>
        </Link>

        {isWizard ? (
          <nav className={styles.nav} aria-label="Langkah pembuatan proyek">
            {WIZARD_STEPS.map((s) => {
              const active = wizardState.step === s.num;
              const disabled = (s.num > 1 && !wizardState.hasProject) || wizardState.isPending;
              return (
                <div key={s.num} className={styles.navRow}>
                  <span
                    className={`${styles.navIndicator} ${active ? styles.navIndicatorActive : ""}`}
                  />
                  <button
                    type="button"
                    disabled={disabled}
                    aria-current={active ? "step" : undefined}
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("geosurv:wizard-goto", { detail: { step: s.num } }),
                      )
                    }
                    className={`${styles.navButton} ${active ? styles.navButtonActive : ""}`}
                  >
                    <span>{s.label}</span>
                  </button>
                </div>
              );
            })}
          </nav>
        ) : (
          <nav className={styles.nav}>
            {items.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={styles.navRow}
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className={`${styles.navIndicator} ${active ? styles.navIndicatorActive : ""}`}
                  />
                  <span
                    className={`${styles.navButton} ${active ? styles.navButtonActive : ""}`}
                  >
                    <img
                      src={active ? item.iconActive : item.icon}
                      alt=""
                      width={20}
                      height={20}
                    />
                    <span>{item.label}</span>
                  </span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {loggedIn ? (
        <form action={logoutAction}>
          <button type="submit" className={styles.logout}>
            <img src="/assets/nav-logout.svg" alt="" width={20} height={20} />
            <span>Logout</span>
          </button>
        </form>
      ) : (
        <Link href="/login" className={styles.logout}>
          <img src="/assets/nav-logout.svg" alt="" width={20} height={20} />
          <span>Login Admin</span>
        </Link>
      )}
    </aside>
  );
}
