"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction, type PasswordFormState } from "./actions";
import styles from "./akun.module.css";

const initialState: PasswordFormState = { status: "idle", message: "" };

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function ChangePasswordDialog({ open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Close and reset after a successful change.
  useEffect(() => {
    if (state.status === "saved") {
      formRef.current?.reset();
      onClose();
    }
  }, [state, onClose]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby="change-password-title"
    >
      <form ref={formRef} className={styles.dialogBody} action={formAction}>
        <h2 id="change-password-title" className={styles.dialogTitle}>
          Ganti Password
        </h2>

        <div className={styles.dialogFields}>
          <div className={styles.dialogField}>
            <label htmlFor="currentPassword">Password Lama</label>
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              placeholder="Masukan password lama"
              required
            />
          </div>
          <div className={styles.dialogField}>
            <label htmlFor="newPassword">Password Baru</label>
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Masukan password baru"
              required
            />
          </div>
          <div className={styles.dialogField}>
            <label htmlFor="confirmPassword">Konfirmasi Password Baru</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Masukan ulang password baru"
              required
            />
          </div>
        </div>

        {state.status === "error" ? (
          <p className={styles.error} role="alert">
            {state.message}
          </p>
        ) : null}

        <div className={styles.dialogActions}>
          <button type="button" className={styles.cancel} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={styles.confirm} disabled={pending}>
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
