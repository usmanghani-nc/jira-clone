import { notFound } from "next/navigation";
import { ProjectSidebar } from "@/components/layout/ProjectSidebar";
import { createServerSupabaseClient } from "@/lib/supabase/server-client";

type Props = {
  children: React.ReactNode;
  params: { projectKey: string };
};

export default async function ProjectLayout({ children, params }: Props) {
  const key = params.projectKey.toUpperCase();
  const supabase = createServerSupabaseClient();
  const { data: project } = await supabase.from("projects").select("id, key, name").eq("key", key).maybeSingle();

  if (!project) {
    notFound();
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      <ProjectSidebar projectKey={project.key} />
      <div className="min-w-0 flex-1 bg-jira-canvas">{children}</div>
    </div>
  );
}
