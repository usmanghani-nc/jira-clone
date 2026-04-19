"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = (key: string) =>
  [
    { href: `/projects/${key}/board`, label: "Active sprint board" },
    { href: `/projects/${key}/backlog`, label: "Backlog" },
    { href: `/projects/${key}/settings`, label: "Project settings" },
  ] as const;

export function ProjectSidebar({ projectKey }: { projectKey: string }) {
  const pathname = usePathname();
  const key = projectKey.toUpperCase();

  return (
    <aside className="w-56 shrink-0 border-r border-jira-border bg-jira-sidebar">
      <div className="border-b border-jira-border px-3 py-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-jira-muted">Project</div>
        <div className="truncate text-sm font-semibold text-jira-ink">{key}</div>
      </div>
      <nav className="flex flex-col gap-0.5 p-2">
        {links(key).map((l) => {
          const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded px-2 py-2 text-sm ${
                active ? "bg-blue-50 font-medium text-jira-primary" : "text-jira-ink hover:bg-jira-hover"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
