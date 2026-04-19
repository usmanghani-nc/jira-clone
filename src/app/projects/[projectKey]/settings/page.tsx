import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server-client";
import { SettingsClient } from "./SettingsClient";

type Props = { params: { projectKey: string } };

export default async function SettingsPage({ params }: Props) {
  const key = params.projectKey.toUpperCase();
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    notFound();
  }

  const { data: project } = await supabase.from("projects").select("id, key").eq("key", key).maybeSingle();
  if (!project) {
    notFound();
  }

  const { data: member } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", project.id)
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <SettingsClient projectId={project.id} projectKey={project.key} initialRole={member?.role ?? "member"} />
  );
}
