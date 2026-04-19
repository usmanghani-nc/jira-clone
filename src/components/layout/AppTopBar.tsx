"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { JiraLogo, JiraWordmark } from "@/components/jira/JiraLogo";
import { useAuth } from "@/components/providers/AuthProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client";

export function AppTopBar() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const supabase = createBrowserSupabaseClient();

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex h-14 items-center border-b border-jira-border bg-jira-nav px-4 text-white">
      <Link href={user ? "/projects" : "/"} className="flex items-center gap-2">
        <JiraLogo className="h-8 w-8 shrink-0" />
        <JiraWordmark className="!text-white text-lg" />
      </Link>

      <div className="ml-auto flex items-center gap-3 text-sm">
        {!loading && user ? (
          <>
            <span className="hidden text-blue-100/90 sm:inline">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded border border-white/20 bg-white/10 px-3 py-1 font-medium text-white hover:bg-white/20"
            >
              Log out
            </button>
          </>
        ) : !loading ? (
          <Link
            href="/login"
            className="rounded bg-white px-3 py-1 font-semibold text-jira-primary hover:bg-blue-50"
          >
            Log in
          </Link>
        ) : null}
      </div>
    </header>
  );
}
