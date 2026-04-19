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
import { BoardKanban } from "@/components/board/BoardKanban";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client";
import type { IssueRow, SprintRow } from "@/types/database";

export function BoardClient({ projectId, projectKey }: { projectId: string; projectKey: string }) {
  const supabase = createBrowserSupabaseClient();
  const { user } = useAuth();
  const currentUserId = user?.id ?? null;
  const [sprint, setSprint] = useState<SprintRow | null>(null);
  const [issues, setIssues] = useState<IssueRow[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilter>(defaultAssigneeFilter);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: active, error: sErr } = await supabase
      .from("sprints")
      .select("*")
      .eq("project_id", projectId)
      .eq("state", "active")
      .maybeSingle();

    if (sErr) {
      setError(sErr.message);
      setLoading(false);
      return;
    }

    setSprint(active);

    if (!active) {
      setIssues([]);
      setLoading(false);
      return;
    }

    const [{ data: rows, error: iErr }, { data: memberRows, error: mErr }] = await Promise.all([
      supabase
        .from("issues")
        .select("*")
        .eq("project_id", projectId)
        .eq("sprint_id", active.id)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase.from("project_members").select("user_id, profiles ( display_name )").eq("project_id", projectId),
    ]);

    if (iErr) {
      setError(iErr.message);
    } else if (mErr) {
      setError(mErr.message);
    } else {
      setIssues(rows ?? []);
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

  async function setStatus(issueId: string, status: IssueRow["status"]) {
    const res = await fetch(`/api/issues/${issueId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      setError(j.error ?? "Update failed");
      return;
    }
    void load();
  }

  const key = projectKey.toUpperCase();

  const assigneeMatch = useMemo(
    () => (issue: IssueRow) => issueMatchesAssigneeFilter(issue, currentUserId, assigneeFilter),
    [assigneeFilter, currentUserId]
  );

  const filteredIssues = useMemo(() => issues.filter(assigneeMatch), [issues, assigneeMatch]);
  const meDisplayName = members.find((m) => m.user_id === currentUserId)?.profiles?.display_name ?? null;

  if (loading) {
    return <p className="p-6 text-sm text-jira-muted">Loading board…</p>;
  }

  if (!sprint) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold text-jira-ink">Active sprint board</h1>
        <p className="mt-2 max-w-xl text-sm text-jira-muted">
          There is no active sprint. Start a sprint from the backlog, or create a new sprint and mark it active.
        </p>
        <Link
          href={`/projects/${key}/backlog`}
          className="mt-4 inline-flex rounded bg-jira-primary px-4 py-2 text-sm font-semibold text-white hover:bg-jira-primary-hover"
        >
          Go to backlog
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-jira-ink">Active sprint board</h1>
          <p className="text-sm text-jira-muted">
            {sprint.name}
            {sprint.goal ? ` · ${sprint.goal}` : ""}
            {filteredIssues.length !== issues.length ? (
              <span className="ml-1 text-jira-primary">
                · Showing {filteredIssues.length} of {issues.length} issues
              </span>
            ) : null}
          </p>
        </div>
        <Link href={`/projects/${key}/backlog`} className="text-sm font-medium text-jira-primary hover:underline">
          Backlog
        </Link>
      </div>
      {error ? <p className="mt-2 text-sm text-jira-danger">{error}</p> : null}
      <div className="mt-4 grid gap-4 lg:grid-cols-[220px_1fr]">
        <div className="lg:sticky lg:top-4 lg:self-start">
          <AssigneeFilterBar
            members={members}
            currentDisplayName={meDisplayName}
            value={assigneeFilter}
            onChange={setAssigneeFilter}
          />
        </div>
        <BoardKanban
          projectKey={key}
          members={members}
          filteredIssues={filteredIssues}
          allIssues={issues}
          assigneeFilterActive={
            assigneeFilter.mineOnly ||
            assigneeFilter.includeUnassigned ||
            assigneeFilter.selectedUserIds.length > 0
          }
          onStatusChange={(issueId, status) => void setStatus(issueId, status)}
        />
      </div>
    </div>
  );
}
