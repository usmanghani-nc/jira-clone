"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AssigneeFilterBar,
  defaultAssigneeFilter,
  issueMatchesAssigneeFilter,
  type AssigneeFilter,
  type MemberOption,
} from "@/components/issues/AssigneeFilterBar";
import { useAuth } from "@/components/providers/AuthProvider";
import { PriorityLozenge, TypeBadge } from "@/components/issues/IssueBadges";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client";
import { formatIssueKey } from "@/lib/issue-ref";
import type { IssueRow, SprintRow } from "@/types/database";

export function BacklogClient({ projectId, projectKey }: { projectId: string; projectKey: string }) {
  const supabase = createBrowserSupabaseClient();
  const { user } = useAuth();
  const currentUserId = user?.id ?? null;
  const key = projectKey.toUpperCase();

  const [issues, setIssues] = useState<IssueRow[]>([]);
  const [sprints, setSprints] = useState<SprintRow[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilter>(defaultAssigneeFilter);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [summary, setSummary] = useState("");
  const [type, setType] = useState<IssueRow["type"]>("story");
  const [creating, setCreating] = useState(false);

  const [sprintName, setSprintName] = useState("");
  const [sprintGoal, setSprintGoal] = useState("");
  const [sprintBusy, setSprintBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [
      { data: issueRows, error: iErr },
      { data: sprintRows, error: sErr },
      { data: memberRows, error: mErr },
    ] = await Promise.all([
      supabase
        .from("issues")
        .select("*")
        .eq("project_id", projectId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase.from("sprints").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      supabase.from("project_members").select("user_id, profiles ( display_name )").eq("project_id", projectId),
    ]);
    if (iErr) setError(iErr.message);
    else if (sErr) setError(sErr.message);
    else if (mErr) setError(mErr.message);
    else {
      setIssues(issueRows ?? []);
      setSprints(sprintRows ?? []);
      const raw = (memberRows ?? []) as unknown as Array<
        MemberOption & { profiles: MemberOption["profiles"] | NonNullable<MemberOption["profiles"]>[] }
      >;
      setMembers(
        raw.map((m) => {
          const prof = m.profiles;
          const single = Array.isArray(prof) ? prof[0] ?? null : prof;
          return { user_id: m.user_id, profiles: single };
        })
      );
    }
    setLoading(false);
  }, [projectId, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.trim()) return;
    setCreating(true);
    setError(null);
    const res = await fetch(`/api/projects/by-key/${key}/issues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary: summary.trim(), type }),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    setCreating(false);
    if (!res.ok) {
      setError(payload.error ?? "Could not create issue");
      return;
    }
    setSummary("");
    void load();
  }

  async function createSprint(e: React.FormEvent) {
    e.preventDefault();
    if (!sprintName.trim()) return;
    setSprintBusy(true);
    setError(null);
    const res = await fetch(`/api/projects/by-key/${key}/sprints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: sprintName.trim(), goal: sprintGoal.trim() || null, state: "planned" }),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    setSprintBusy(false);
    if (!res.ok) {
      setError(payload.error ?? "Could not create sprint");
      return;
    }
    setSprintName("");
    setSprintGoal("");
    void load();
  }

  async function assignToSprint(issueId: string, sprintId: string | null) {
    const res = await fetch(`/api/issues/${issueId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sprint_id: sprintId }),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      setError(j.error ?? "Update failed");
      return;
    }
    void load();
  }

  async function activateSprint(sprintId: string) {
    setError(null);
    const res = await fetch(`/api/sprints/${sprintId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state: "active" }),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      setError(j.error ?? "Could not start sprint");
      return;
    }
    void load();
  }

  const backlogIssues = issues.filter((i) => i.sprint_id === null);
  const plannedSprints = sprints.filter((s) => s.state === "planned");
  const activeSprint = sprints.find((s) => s.state === "active") ?? null;

  const assigneeMatch = useMemo(
    () => (issue: IssueRow) => issueMatchesAssigneeFilter(issue, currentUserId, assigneeFilter),
    [assigneeFilter, currentUserId]
  );

  const backlogFiltered = backlogIssues.filter(assigneeMatch);
  const filterActive =
    assigneeFilter.mineOnly ||
    assigneeFilter.includeUnassigned ||
    assigneeFilter.selectedUserIds.length > 0;

  const meDisplayName = members.find((m) => m.user_id === currentUserId)?.profiles?.display_name ?? null;

  if (loading) {
    return <p className="p-6 text-sm text-jira-muted">Loading backlog…</p>;
  }

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-jira-ink">Backlog</h1>
          <p className="text-sm text-jira-muted">
            Plan work, shape sprints, and move issues onto the board when a sprint is active.
          </p>
        </div>
        <Link href={`/projects/${key}/board`} className="text-sm font-medium text-jira-primary hover:underline">
          Active board
        </Link>
      </div>
      {error ? <p className="mt-2 text-sm text-jira-danger">{error}</p> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded border border-jira-border bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-jira-ink">Create issue</h2>
          <form onSubmit={(e) => void createIssue(e)} className="mt-3 space-y-3">
            <input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What needs to be done?"
              className="w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
            />
            <div className="flex flex-wrap gap-2">
              <label className="text-xs text-jira-muted">
                Type
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as IssueRow["type"])}
                  className="ml-1 rounded border border-jira-border px-2 py-1 text-sm"
                >
                  <option value="story">Story</option>
                  <option value="task">Task</option>
                  <option value="bug">Bug</option>
                  <option value="epic">Epic</option>
                  <option value="subtask">Sub-task</option>
                </select>
              </label>
              <button
                type="submit"
                disabled={creating}
                className="rounded bg-jira-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-jira-primary-hover disabled:opacity-60"
              >
                Create
              </button>
            </div>
          </form>
        </section>

        <section className="rounded border border-jira-border bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-jira-ink">Create sprint</h2>
          <form onSubmit={(e) => void createSprint(e)} className="mt-3 space-y-3">
            <input
              value={sprintName}
              onChange={(e) => setSprintName(e.target.value)}
              placeholder="Sprint name"
              className="w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
            />
            <input
              value={sprintGoal}
              onChange={(e) => setSprintGoal(e.target.value)}
              placeholder="Sprint goal (optional)"
              className="w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
            />
            <button
              type="submit"
              disabled={sprintBusy}
              className="rounded bg-jira-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-jira-primary-hover disabled:opacity-60"
            >
              Add sprint
            </button>
          </form>
        </section>
      </div>

      {activeSprint ? (
        <p className="mt-6 text-sm text-jira-muted">
          Active sprint: <span className="font-semibold text-jira-ink">{activeSprint.name}</span> — open the board to
          track columns.
        </p>
      ) : (
        <p className="mt-6 text-sm text-jira-muted">No active sprint. Start one from a planned sprint below.</p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_220px]">
        <div className="space-y-4">
        <section className="rounded border border-jira-border bg-jira-sidebar">
          <header className="border-b border-jira-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-jira-muted">
            Backlog ({backlogFiltered.length}
            {filterActive ? (
              <span className="font-normal text-jira-muted"> · {backlogIssues.length} total</span>
            ) : null}
            )
          </header>
          <ul className="divide-y divide-jira-border">
            {backlogFiltered.map((issue) => (
              <li key={issue.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                <TypeBadge type={issue.type} />
                <PriorityLozenge priority={issue.priority} />
                <Link href={`/projects/${key}/issue/${formatIssueKey(key, issue.number)}`} className="font-mono text-xs font-semibold text-jira-primary hover:underline">
                  {formatIssueKey(key, issue.number)}
                </Link>
                <span className="min-w-0 flex-1 text-jira-ink">{issue.summary}</span>
                <label className="flex items-center gap-1 text-xs text-jira-muted">
                  Sprint
                  <select
                    className="rounded border border-jira-border bg-white px-1 py-0.5 text-jira-ink"
                    value={issue.sprint_id ?? ""}
                    onChange={(e) => void assignToSprint(issue.id, e.target.value || null)}
                  >
                    <option value="">None</option>
                    {sprints
                      .filter((s) => s.state !== "completed")
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.state})
                        </option>
                      ))}
                  </select>
                </label>
              </li>
            ))}
            {backlogFiltered.length === 0 ? (
              <li className="px-3 py-4 text-sm text-jira-muted">
                {backlogIssues.length === 0
                  ? "No issues in the backlog yet."
                  : "No issues match the assignee filter."}
              </li>
            ) : null}
          </ul>
        </section>

        {plannedSprints.map((sprint) => {
          const inSprint = issues.filter((i) => i.sprint_id === sprint.id);
          const inSprintFiltered = inSprint.filter(assigneeMatch);
          return (
            <section key={sprint.id} className="rounded border border-jira-border bg-white shadow-card">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-jira-border px-3 py-2">
                <div>
                  <div className="text-sm font-semibold text-jira-ink">{sprint.name}</div>
                  {sprint.goal ? <div className="text-xs text-jira-muted">{sprint.goal}</div> : null}
                  {filterActive ? (
                    <div className="text-xs text-jira-muted">
                      Showing {inSprintFiltered.length} of {inSprint.length} issues
                    </div>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => void activateSprint(sprint.id)}
                  className="rounded bg-jira-success px-3 py-1 text-xs font-semibold text-white hover:opacity-90"
                >
                  Start sprint
                </button>
              </header>
              <ul className="divide-y divide-jira-border">
                {inSprintFiltered.map((issue) => (
                  <li key={issue.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                    <TypeBadge type={issue.type} />
                    <Link href={`/projects/${key}/issue/${formatIssueKey(key, issue.number)}`} className="font-mono text-xs font-semibold text-jira-primary hover:underline">
                      {formatIssueKey(key, issue.number)}
                    </Link>
                    <span className="min-w-0 flex-1 text-jira-ink">{issue.summary}</span>
                    <button
                      type="button"
                      onClick={() => void assignToSprint(issue.id, null)}
                      className="text-xs font-medium text-jira-primary hover:underline"
                    >
                      To backlog
                    </button>
                  </li>
                ))}
                {inSprintFiltered.length === 0 ? (
                  <li className="px-3 py-3 text-sm text-jira-muted">
                    {inSprint.length === 0
                      ? "Drag work here in a real Jira — for now, assign issues using the backlog list."
                      : "No issues match the assignee filter."}
                  </li>
                ) : null}
              </ul>
            </section>
          );
        })}
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          <AssigneeFilterBar
            members={members}
            currentDisplayName={meDisplayName}
            value={assigneeFilter}
            onChange={setAssigneeFilter}
          />
        </div>
      </div>
    </div>
  );
}
