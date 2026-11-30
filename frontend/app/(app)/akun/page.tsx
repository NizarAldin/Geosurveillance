/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { avatarSrc, getProfil } from "../../lib/api/account";
import { requireSession } from "../../lib/session";
import AvatarEditor from "./AvatarEditor";
import ProfileForm from "./ProfileForm";
import styles from "./akun.module.css";

export const metadata: Metadata = {
  title: "Akun | GeoSurveillance",
};

export default async function AccountPage() {
  const session = await requireSession("/akun");
  const profil = await getProfil(session.token);

  return (
    <div className={styles.page}>
      <aside className={styles.card}>
        <AvatarEditor src={avatarSrc(profil.avatar_url) ?? "/assets/avatar-placeholder.svg"} />
        <div className={styles.identity}>
          <p className={styles.name}>{profil.username || profil.email}</p>
          {profil.bio ? <p className={styles.tagline}>{profil.bio}</p> : null}
        </div>
        <div className={styles.tab} aria-current="page">
          <img src="/assets/icon-person-circle.svg" alt="" width={20} height={20} />
          <span>Informasi Personal</span>
        </div>
      </aside>

      <section className={styles.panel}>
        <h1 className={styles.heading}>Personal Information</h1>
        <ProfileForm profil={profil} />
      </section>
    </div>
  );
}
