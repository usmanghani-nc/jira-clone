"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/projects";
  const supabase = createBrowserSupabaseClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signError) {
      setError(signError.message);
      return;
    }
    router.push(next.startsWith("/") ? next : "/projects");
    router.refresh();
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-jira-ink">Log in to continue</h1>
      <p className="mt-1 text-sm text-jira-muted">Use the account you created in Supabase Auth.</p>
      <form onSubmit={(e) => void onSubmit(e)} className="mt-8 space-y-4 rounded border border-jira-border bg-white p-6 shadow-card">
        <label className="block text-sm font-medium text-jira-ink">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
          />
        </label>
        <label className="block text-sm font-medium text-jira-ink">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
          />
        </label>
        {error ? <p className="text-sm text-jira-danger">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-jira-primary py-2 text-sm font-semibold text-white hover:bg-jira-primary-hover disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Log in"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-jira-muted">
        No account?{" "}
        <Link href="/signup" className="font-medium text-jira-primary hover:underline">
          Sign up
        </Link>
      </p>
    </>
  );
}
