"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "../login/actions";
import styles from "./auth.module.css";

const initialState: LoginState = { error: null };

export default function AuthForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form className={`${styles.form} ${styles.formLogin}`} action={formAction}>
      <h1 className={styles.title}>Selamat Datang!</h1>

      {next ? <input type="hidden" name="next" value={next} /> : null}

      <label className={styles.label} htmlFor="username">
        Username
      </label>
      <input
        id="username"
        name="username"
        type="text"
        autoComplete="username"
        className={styles.input}
        placeholder="Masukan Username"
        required
      />

      <label className={`${styles.label} ${styles.labelNext}`} htmlFor="password">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        className={styles.input}
        placeholder="Masukan Password"
        required
      />

      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? "Memproses..." : "Login"}
      </button>

      {state.error ? (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
