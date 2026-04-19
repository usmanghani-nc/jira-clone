"use client";

import { useCallback, useEffect, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client";

type Member = {
  user_id: string;
  role: string;
  profiles: { display_name: string } | null;
};

export function SettingsClient({
  projectId,
  projectKey,
  initialRole,
}: {
  projectId: string;
  projectKey: string;
  initialRole: string;
}) {
  const supabase = createBrowserSupabaseClient();
  const key = projectKey.toUpperCase();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: qErr } = await supabase
      .from("project_members")
      .select("user_id, role, profiles ( display_name )")
      .eq("project_id", projectId);
    if (qErr) {
      setError(qErr.message);
    } else {
      const rows = (data ?? []) as unknown as Array<
        Member & { profiles: Member["profiles"] | NonNullable<Member["profiles"]>[] }
      >;
      setMembers(
        rows.map((m) => {
          const prof = m.profiles;
          const single = Array.isArray(prof) ? prof[0] ?? null : prof;
          return { user_id: m.user_id, role: m.role, profiles: single };
        })
      );
    }
    setLoading(false);
  }, [projectId, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/projects/by-key/${key}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(payload.error ?? "Invite failed");
      return;
    }
    setEmail("");
    void load();
  }

  if (initialRole !== "admin") {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold text-jira-ink">Project settings</h1>
        <p className="mt-2 text-sm text-jira-muted">Only project admins can manage members.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-xl font-semibold text-jira-ink">Project settings</h1>
      <p className="text-sm text-jira-muted">Invite collaborators by Supabase Auth email.</p>
      {error ? <p className="mt-2 text-sm text-jira-danger">{error}</p> : null}

      <section className="mt-6 max-w-lg rounded border border-jira-border bg-white p-4 shadow-card">
        <h2 className="text-sm font-semibold text-jira-ink">Add member</h2>
        <form onSubmit={(e) => void invite(e)} className="mt-3 flex flex-wrap gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@company.com"
            className="min-w-[200px] flex-1 rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded bg-jira-primary px-4 py-2 text-sm font-semibold text-white hover:bg-jira-primary-hover disabled:opacity-60"
          >
            Add
          </button>
        </form>
      </section>

      <section className="mt-8 max-w-2xl">
        <h2 className="text-sm font-semibold text-jira-ink">Members</h2>
        {loading ? <p className="mt-2 text-sm text-jira-muted">Loading…</p> : null}
        <ul className="mt-2 divide-y divide-jira-border rounded border border-jira-border bg-white shadow-card">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="font-medium text-jira-ink">{m.profiles?.display_name ?? m.user_id}</span>
              <span className="text-xs uppercase text-jira-muted">{m.role}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
