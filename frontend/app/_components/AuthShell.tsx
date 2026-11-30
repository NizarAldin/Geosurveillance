import styles from "./auth.module.css";

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className={styles.screen}>
      <div className={styles.card}>{children}</div>
    </main>
  );
}
