/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import styles from "./shell.module.css";

export default function Topbar({ username, avatarSrc }: { username?: string; avatarSrc?: string | null }) {
  const isLoggedIn = Boolean(username);

  return (
    <header className={styles.topbar}>
      <div className={styles.user}>
        <img
          src={avatarSrc ?? "/assets/avatar-user.svg"}
          alt=""
          width={40}
          height={40}
          style={{ borderRadius: "50%", objectFit: "cover" }}
        />
        <span className={styles.userName}>
          {isLoggedIn ? `${username} (Admin)` : "Akses Publik (Warga)"}
        </span>
      </div>
      {isLoggedIn ? (
        <Link href="/akun" className={styles.profile} aria-label="Profil Admin">
          <img src="/assets/icon-person.svg" alt="" width={24} height={24} />
        </Link>
      ) : (
        <Link href="/login" className={styles.profile} aria-label="Login Admin" title="Login Admin">
          <img src="/assets/icon-person.svg" alt="" width={24} height={24} />
        </Link>
      )}
    </header>
  );
}
