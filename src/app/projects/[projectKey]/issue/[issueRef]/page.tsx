import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server-client";
import { parseIssueKey } from "@/lib/issue-ref";
import { IssueDetailClient } from "./IssueDetailClient";

type Props = { params: { projectKey: string; issueRef: string } };

export default async function IssuePage({ params }: Props) {
  const key = params.projectKey.toUpperCase();
  const num = parseIssueKey(key, params.issueRef);
  if (num === null) {
    notFound();
  }

  const supabase = createServerSupabaseClient();
  const { data: project } = await supabase.from("projects").select("id, key").eq("key", key).maybeSingle();
  if (!project) {
    notFound();
  }

  const { data: issue } = await supabase
    .from("issues")
    .select("*")
    .eq("project_id", project.id)
    .eq("number", num)
    .maybeSingle();

  if (!issue) {
    notFound();
  }

  return <IssueDetailClient projectId={project.id} projectKey={project.key} initialIssue={issue} />;
}
