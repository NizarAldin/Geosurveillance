"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "../../login/actions";
import styles from "./shell.module.css";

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
  const items = loggedIn ? adminItems : publicItems;

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarTop}>
        <Link href="/" className={styles.brand} aria-label="GeoSurveillance">
          <span className={styles.brandMark}>
            <img src="/assets/logo.svg" alt="" width={36} height={36} />
          </span>
          <span className={styles.brandText}>GeoSurveillance</span>
        </Link>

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
