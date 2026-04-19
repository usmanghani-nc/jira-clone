import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server-client";

export default async function ProjectsPage() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: projects, error } = await supabase
    .from("projects")
    .select("id, key, name, description, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="p-6">
        <p className="text-jira-danger">Could not load projects: {error.message}</p>
        <p className="mt-2 text-sm text-jira-muted">Check Supabase env vars and that migrations have been applied.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-jira-ink">Projects</h1>
          <p className="text-sm text-jira-muted">Open a project to manage backlog, sprints, and the board.</p>
        </div>
        <Link
          href="/projects/new"
          className="rounded bg-jira-primary px-4 py-2 text-sm font-semibold text-white hover:bg-jira-primary-hover"
        >
          Create project
        </Link>
      </div>
      <ul className="mt-6 space-y-2">
        {(projects ?? []).map((p) => (
          <li key={p.id}>
            <Link
              href={`/projects/${p.key}/board`}
              className="flex items-center justify-between rounded border border-jira-border bg-white px-4 py-3 shadow-card hover:bg-jira-hover"
            >
              <div>
                <div className="text-xs font-bold uppercase text-jira-primary">{p.key}</div>
                <div className="font-medium text-jira-ink">{p.name}</div>
                {p.description ? <div className="text-sm text-jira-muted">{p.description}</div> : null}
              </div>
              <span className="text-sm text-jira-primary">Open →</span>
            </Link>
          </li>
        ))}
      </ul>
      {projects?.length === 0 ? (
        <p className="mt-6 text-sm text-jira-muted">
          No projects yet.{" "}
          <Link href="/projects/new" className="font-medium text-jira-primary hover:underline">
            Create your first project
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
