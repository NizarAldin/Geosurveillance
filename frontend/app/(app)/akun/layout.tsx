import { requireSession } from "../../lib/session";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireSession("/akun");
  return <>{children}</>;
}
