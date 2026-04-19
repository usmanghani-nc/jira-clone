import Link from "next/link";
import { JiraLogo } from "@/components/jira/JiraLogo";

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-20 text-center">
      <JiraLogo className="mb-6 h-16 w-16" />
      <h1 className="text-3xl font-semibold text-jira-ink">Plan sprints, track issues, ship work.</h1>
      <p className="mt-3 text-jira-muted">
        A production-style Jira experience built with Next.js App Router and Supabase: projects, issues,
        sprint planning, boards, and comments—without leaving your browser.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/signup"
          className="rounded bg-jira-primary px-5 py-2.5 font-semibold text-white shadow-card hover:bg-jira-primary-hover"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded border border-jira-border bg-white px-5 py-2.5 font-semibold text-jira-primary hover:bg-jira-hover"
        >
          Log in
        </Link>
      </div>
    </div>
  );
}
