"use client";

/* eslint-disable @next/next/no-img-element */
import { useActionState, useRef } from "react";
import { uploadAvatarAction, type AvatarState } from "./actions";
import styles from "./akun.module.css";

const initialState: AvatarState = { status: "idle", message: "" };

// The pencil on the photo opens the file picker; choosing a file uploads it right away.
export default function AvatarEditor({ src }: { src: string }) {
  const [state, formAction, pending] = useActionState(uploadAvatarAction, initialState);
  const input = useRef<HTMLInputElement>(null);

  return (
    <form action={formAction} className={styles.avatarWrap}>
      <img className={styles.avatar} src={src} alt="" width={154} height={154} />
      <input
        ref={input}
        type="file"
        name="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      />
      <button
        type="button"
        className={styles.edit}
        aria-label="Ubah foto profil"
        disabled={pending}
        onClick={() => input.current?.click()}
      >
        <img src="/assets/icon-pencil.svg" alt="" width={20} height={20} />
      </button>
      {state.status === "error" ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
