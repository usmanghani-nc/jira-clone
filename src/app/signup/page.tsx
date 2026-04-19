"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client";

export default function SignupPage() {
  const router = useRouter();
  const supabase = createBrowserSupabaseClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName.trim() || email.split("@")[0],
        },
      },
    });
    setBusy(false);
    if (signError) {
      setError(signError.message);
      return;
    }
    router.push("/projects");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold text-jira-ink">Create your account</h1>
      <p className="mt-1 text-sm text-jira-muted">We will create your workspace profile automatically.</p>
      <form onSubmit={(e) => void onSubmit(e)} className="mt-8 space-y-4 rounded border border-jira-border bg-white p-6 shadow-card">
        <label className="block text-sm font-medium text-jira-ink">
          Display name
          <input
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded border border-jira-border px-3 py-2 text-sm outline-none ring-jira-primary focus:ring-2"
            placeholder="Ada Lovelace"
          />
        </label>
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
            autoComplete="new-password"
            required
            minLength={6}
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
          {busy ? "Creating account…" : "Sign up"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-jira-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-jira-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
