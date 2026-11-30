import { requireSession } from "../../lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The dashboard requires a valid session; the map (/peta) stays public.
  await requireSession("/dashboard");
  return <>{children}</>;
}
