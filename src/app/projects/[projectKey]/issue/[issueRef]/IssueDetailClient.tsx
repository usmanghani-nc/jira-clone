"use client";

import { useCallback, useEffect, useState } from "react";
import { PriorityLozenge, TypeBadge } from "@/components/issues/IssueBadges";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client";
import { formatIssueKey } from "@/lib/issue-ref";
import type { CommentRow, IssuePriority, IssueRow, IssueStatus, IssueType } from "@/types/database";

type CommentWithProfile = CommentRow & {
  profiles: { display_name: string } | null;
};

type MemberOption = { user_id: string; profiles: { display_name: string } | null };

export function IssueDetailClient({
  projectId,
  projectKey,
  initialIssue,
}: {
  projectId: string;
  projectKey: string;
  initialIssue: IssueRow;
}) {
  const supabase = createBrowserSupabaseClient();
  const key = projectKey.toUpperCase();
  const [issue, setIssue] = useState<IssueRow>(initialIssue);
  const [comments, setComments] = useState<CommentWithProfile[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);

  const loadComments = useCallback(async () => {
    const { data, error: cErr } = await supabase
      .from("issue_comments")
      .select("id, issue_id, author_id, body, created_at, updated_at, profiles ( display_name )")
      .eq("issue_id", issue.id)
      .order("created_at", { ascending: true });
    if (cErr) {
      setError(cErr.message);
    } else {
      const rows = (data ?? []) as unknown as Array<
        CommentRow & { profiles: { display_name: string } | { display_name: string }[] | null }
      >;
      const normalized: CommentWithProfile[] = rows.map((r) => {
        const prof = r.profiles;
        const singleProfile = Array.isArray(prof) ? prof[0] ?? null : prof;
        return { ...r, profiles: singleProfile };
      });
      setComments(normalized);
    }
  }, [issue.id, supabase]);

  const loadMembers = useCallback(async () => {
    const { data, error: mErr } = await supabase
      .from("project_members")
      .select("user_id, profiles ( display_name )")
      .eq("project_id", projectId);
    if (!mErr) {
      const rows = (data ?? []) as unknown as Array<
        MemberOption & { profiles: MemberOption["profiles"] | NonNullable<MemberOption["profiles"]>[] }
      >;
      setMembers(
        rows.map((m) => {
          const prof = m.profiles;
          const single = Array.isArray(prof) ? prof[0] ?? null : prof;
          return { user_id: m.user_id, profiles: single };
        })
      );
    }
  }, [projectId, supabase]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await Promise.all([loadComments(), loadMembers()]);
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadComments, loadMembers]);

  async function patchIssue(patch: Partial<IssueRow>) {
    setError(null);
    const res = await fetch(`/api/issues/${issue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string; issue?: IssueRow };
    if (!res.ok) {
      setError(payload.error ?? "Update failed");
      return;
    }
    if (payload.issue) {
      setIssue(payload.issue);
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommentBusy(true);
    setError(null);
    const res = await fetch(`/api/issues/${issue.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: commentText.trim() }),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    setCommentBusy(false);
    if (!res.ok) {
      setError(payload.error ?? "Could not add comment");
      return;
    }
    setCommentText("");
    void loadComments();
  }

  async function deleteComment(id: string) {
    if (!confirm("Delete this comment?")) return;
    const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      setError(j.error ?? "Delete failed");
      return;
    }
    void loadComments();
  }

  return (
    <div className="p-4 md:p-6">
      <div className="mx-auto max-w-4xl space-y-4">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <TypeBadge type={issue.type} />
            <PriorityLozenge priority={issue.priority} />
            <span className="font-mono text-sm font-semibold text-jira-primary">
              {formatIssueKey(key, issue.number)}
            </span>
          </div>
          <input
            value={issue.summary}
            onChange={(e) => setIssue({ ...issue, summary: e.target.value })}
            onBlur={() => void patchIssue({ summary: issue.summary })}
            className="mt-2 w-full border-b-2 border-transparent text-2xl font-semibold text-jira-ink outline-none hover:border-jira-border focus:border-jira-primary"
          />
        </header>

        {error ? <p className="text-sm text-jira-danger">{error}</p> : null}

        <div className="grid gap-4 md:grid-cols-3">
          <section className="md:col-span-2 space-y-3 rounded border border-jira-border bg-white p-4 shadow-card">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-jira-muted">Description</h2>
            <textarea
              value={issue.description ?? ""}
              onChange={(e) => setIssue({ ...issue, description: e.target.value })}
              onBlur={() => void patchIssue({ description: issue.description })}
              rows={8}
              className="w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
              placeholder="Add a description…"
            />
          </section>

          <aside className="space-y-3 rounded border border-jira-border bg-jira-sidebar p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-jira-muted">Details</h2>
            <label className="block text-xs text-jira-muted">
              Status
              <select
                value={issue.status}
                onChange={(e) => {
                  const status = e.target.value as IssueStatus;
                  setIssue({ ...issue, status });
                  void patchIssue({ status });
                }}
                className="mt-1 w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </label>
            <label className="block text-xs text-jira-muted">
              Priority
              <select
                value={issue.priority}
                onChange={(e) => {
                  const priority = e.target.value as IssuePriority;
                  setIssue({ ...issue, priority });
                  void patchIssue({ priority });
                }}
                className="mt-1 w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm"
              >
                <option value="lowest">Lowest</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="highest">Highest</option>
              </select>
            </label>
            <label className="block text-xs text-jira-muted">
              Type
              <select
                value={issue.type}
                onChange={(e) => {
                  const type = e.target.value as IssueType;
                  setIssue({ ...issue, type });
                  void patchIssue({ type });
                }}
                className="mt-1 w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm"
              >
                <option value="story">Story</option>
                <option value="task">Task</option>
                <option value="bug">Bug</option>
                <option value="epic">Epic</option>
                <option value="subtask">Sub-task</option>
              </select>
            </label>
            <label className="block text-xs text-jira-muted">
              Assignee
              <select
                value={issue.assignee_id ?? ""}
                onChange={(e) => {
                  const assignee_id = e.target.value || null;
                  setIssue({ ...issue, assignee_id });
                  void patchIssue({ assignee_id });
                }}
                className="mt-1 w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profiles?.display_name ?? m.user_id}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs text-jira-muted">
              Story points
              <input
                type="number"
                value={issue.story_points ?? ""}
                onChange={(e) =>
                  setIssue({
                    ...issue,
                    story_points: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                onBlur={() => void patchIssue({ story_points: issue.story_points })}
                className="mt-1 w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm"
              />
            </label>
          </aside>
        </div>

        <section className="rounded border border-jira-border bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-jira-ink">Activity</h2>
          {loading ? <p className="mt-2 text-sm text-jira-muted">Loading comments…</p> : null}
          <ul className="mt-4 space-y-3">
            {comments.map((c) => (
              <li key={c.id} className="border-t border-jira-border pt-3 first:border-t-0 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-jira-ink">
                    {c.profiles?.display_name ?? "Unknown"}
                  </span>
                  <div className="flex items-center gap-2">
                    <time className="text-xs text-jira-muted">{new Date(c.created_at).toLocaleString()}</time>
                    <button
                      type="button"
                      onClick={() => void deleteComment(c.id)}
                      className="text-xs text-jira-danger hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-jira-ink">{c.body}</p>
              </li>
            ))}
          </ul>
          <form onSubmit={(e) => void submitComment(e)} className="mt-4 space-y-2 border-t border-jira-border pt-4">
            <label className="block text-xs font-semibold uppercase tracking-wide text-jira-muted">
              Add comment
            </label>
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              rows={3}
              className="w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
              placeholder="Collaborate with your team…"
            />
            <button
              type="submit"
              disabled={commentBusy}
              className="rounded bg-jira-primary px-4 py-2 text-sm font-semibold text-white hover:bg-jira-primary-hover disabled:opacity-60"
            >
              Comment
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
