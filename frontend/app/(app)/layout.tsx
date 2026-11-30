import Sidebar from "../_components/shell/Sidebar";
import Topbar from "../_components/shell/Topbar";
import styles from "../_components/shell/shell.module.css";
import { avatarSrc } from "../lib/api/account";
import { getSession } from "../lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <div className={styles.shell}>
      <Sidebar loggedIn={Boolean(session)} />
      <div className={styles.column}>
        {session ? (
          <Topbar username={session.username} avatarSrc={avatarSrc(session.avatarUrl)} />
        ) : null}
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
