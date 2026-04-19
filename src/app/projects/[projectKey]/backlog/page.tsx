import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server-client";
import { BacklogClient } from "./BacklogClient";

type Props = { params: { projectKey: string } };

export default async function BacklogPage({ params }: Props) {
  const key = params.projectKey.toUpperCase();
  const supabase = createServerSupabaseClient();
  const { data: project } = await supabase.from("projects").select("id, key").eq("key", key).maybeSingle();
  if (!project) {
    notFound();
  }
  return <BacklogClient projectId={project.id} projectKey={project.key} />;
}
