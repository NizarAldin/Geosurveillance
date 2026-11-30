import { requireSession } from "../../lib/session";

export default async function ProjectLayout({ children }: { children: React.ReactNode }) {
  // Everything under /project requires a logged-in user.
  await requireSession("/project");
  return <>{children}</>;
}
