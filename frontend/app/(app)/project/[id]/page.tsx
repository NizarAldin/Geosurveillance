import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiError } from "../../../lib/api/http";
import { getProject, getProjectCases, getProjectResume } from "../../../lib/api/projects";
import { requireSession } from "../../../lib/session";
import ProjectDetailClient from "./ProjectDetailClient";

export const metadata: Metadata = {
  title: "Detail Proyek | GeoSurveillance",
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  const session = await requireSession(`/project/${id}`);

  try {
    const [project, resume, cases] = await Promise.all([
      getProject(session.token, id),
      getProjectResume(session.token, id),
      getProjectCases(session.token, id),
    ]);

    return (
      <ProjectDetailClient
        initialProject={project}
        initialResume={resume}
        initialCases={cases}
      />
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
