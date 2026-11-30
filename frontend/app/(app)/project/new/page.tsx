import type { Metadata } from "next";
import { getProject, getProjectCases, getProjectResume } from "../../../lib/api/projects";
import { requireSession } from "../../../lib/session";
import ProjectWizard from "./ProjectWizard";

export const metadata: Metadata = {
  title: "Buat Proyek Baru | GeoSurveillance",
};

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const session = await requireSession("/project/new");
  const { draft } = await searchParams;
  const draftId = draft ? Number(draft) : NaN;

  if (Number.isInteger(draftId) && draftId > 0) {
    try {
      const [project, cases, resume] = await Promise.all([
        getProject(session.token, draftId),
        getProjectCases(session.token, draftId),
        getProjectResume(session.token, draftId),
      ]);
      return (
        <ProjectWizard
          initialProject={project}
          initialCases={cases}
          initialResume={resume}
        />
      );
    } catch {
      // If draft ID is invalid/missing, fall back to a fresh wizard
    }
  }

  return <ProjectWizard />;
}
