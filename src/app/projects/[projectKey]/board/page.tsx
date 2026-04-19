import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server-client";
import { BoardClient } from "./BoardClient";

type Props = { params: { projectKey: string } };

export default async function BoardPage({ params }: Props) {
  const key = params.projectKey.toUpperCase();
  const supabase = createServerSupabaseClient();
  const { data: project } = await supabase.from("projects").select("id, key").eq("key", key).maybeSingle();
  if (!project) {
    notFound();
  }
  return <BoardClient projectId={project.id} projectKey={project.key} />;
}
