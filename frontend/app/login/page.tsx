import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthShell from "../_components/AuthShell";
import AuthForm from "../_components/AuthForm";
import { getSession } from "../lib/session";

export const metadata: Metadata = {
  title: "Login | GeoSurveillance",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  if (await getSession()) redirect("/dashboard");

  return (
    <AuthShell>
      <AuthForm next={next} />
    </AuthShell>
  );
}
