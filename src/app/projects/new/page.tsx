"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewProjectPage() {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, name, description }),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string; project?: { key: string } };
    setBusy(false);
    if (!res.ok) {
      setError(payload.error ?? "Could not create project");
      return;
    }
    if (payload.project?.key) {
      router.push(`/projects/${payload.project.key}/board`);
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <Link href="/projects" className="text-sm font-medium text-jira-primary hover:underline">
        ← Back to projects
      </Link>
      <h1 className="mt-4 text-2xl font-semibold text-jira-ink">Create project</h1>
      <p className="text-sm text-jira-muted">
        Choose a short key (like <span className="font-mono">SCRUM</span>) used in issue IDs.
      </p>
      <form onSubmit={(e) => void onSubmit(e)} className="mt-6 space-y-4 rounded border border-jira-border bg-white p-6 shadow-card">
        <label className="block text-sm font-medium text-jira-ink">
          Key
          <input
            value={key}
            onChange={(e) => setKey(e.target.value.toUpperCase())}
            required
            maxLength={10}
            pattern="[A-Z][A-Z0-9]{1,9}"
            className="mt-1 w-full rounded border border-jira-border px-3 py-2 font-mono text-sm uppercase outline-none ring-jira-primary focus:ring-2"
            placeholder="DEMO"
          />
        </label>
        <label className="block text-sm font-medium text-jira-ink">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
            placeholder="Demo project"
          />
        </label>
        <label className="block text-sm font-medium text-jira-ink">
          Description <span className="font-normal text-jira-muted">(optional)</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
          />
        </label>
        {error ? <p className="text-sm text-jira-danger">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-jira-primary py-2 text-sm font-semibold text-white hover:bg-jira-primary-hover disabled:opacity-60"
        >
          {busy ? "Creating…" : "Create project"}
        </button>
      </form>
    </div>
  );
}
