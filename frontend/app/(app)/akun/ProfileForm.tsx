"use client";

/* eslint-disable @next/next/no-img-element */
import { useActionState, useCallback, useState } from "react";
import { ROLE_LABEL } from "../../lib/api/account";
import type { Profil } from "../../lib/types";
import ChangePasswordDialog from "./ChangePasswordDialog";
import { updateProfileAction, type ProfileFormState } from "./actions";
import styles from "./akun.module.css";

const initialState: ProfileFormState = { status: "idle", message: "" };

export default function ProfileForm({ profil }: { profil: Profil }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const closePassword = useCallback(() => setPasswordOpen(false), []);

  return (
    <>
      <form className={styles.form} action={formAction}>
        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="username">Username</label>
            <input id="username" name="username" defaultValue={profil.username ?? ""} required />
          </div>
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" defaultValue={profil.email} required />
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="phone">No. Telp</label>
            <input id="phone" name="phone" type="tel" defaultValue={profil.phone ?? ""} />
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Role</span>
            <div className={styles.locked} aria-readonly="true">
              {ROLE_LABEL}
              <img src="/assets/icon-lock-chevron.svg" alt="" width={20} height={20} />
            </div>
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className={styles.changePassword}
                onClick={() => setPasswordOpen(true)}
              >
                Ganti Password
              </button>
            </div>
            <input id="password" value="********" readOnly aria-readonly="true" />
          </div>
          <div className={styles.field}>
            <label htmlFor="bio">Bio</label>
            <input id="bio" name="bio" maxLength={100} defaultValue={profil.bio ?? ""} placeholder="Teks singkat di bawah nama" />
          </div>
        </div>

        <div className={styles.actions}>
          {state.status !== "idle" ? (
            <p
              className={state.status === "error" ? styles.error : styles.success}
              role={state.status === "error" ? "alert" : "status"}
            >
              {state.message}
            </p>
          ) : null}
          <button type="submit" className={styles.save} disabled={pending}>
            Simpan Perubahan
          </button>
        </div>
      </form>

      <ChangePasswordDialog open={passwordOpen} onClose={closePassword} />
    </>
  );
}
