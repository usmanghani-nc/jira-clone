"use client";

import type { IssueRow } from "@/types/database";

export type AssigneeFilter = {
  mineOnly: boolean;
  selectedUserIds: string[];
  includeUnassigned: boolean;
};

export const defaultAssigneeFilter: AssigneeFilter = {
  mineOnly: false,
  selectedUserIds: [],
  includeUnassigned: false,
};

export type MemberOption = {
  user_id: string;
  profiles: { display_name: string } | null;
};

export function issueMatchesAssigneeFilter(
  issue: IssueRow,
  currentUserId: string | null,
  f: AssigneeFilter
): boolean {
  if (f.mineOnly) {
    return Boolean(currentUserId && issue.assignee_id === currentUserId);
  }
  const selected = new Set(f.selectedUserIds);
  const hasUserPick = selected.size > 0 || f.includeUnassigned;
  if (!hasUserPick) {
    return true;
  }
  const a = issue.assignee_id;
  if (f.includeUnassigned && a === null) {
    return true;
  }
  if (a !== null && selected.has(a)) {
    return true;
  }
  return false;
}

type Props = {
  members: MemberOption[];
  currentDisplayName?: string | null;
  value: AssigneeFilter;
  onChange: (next: AssigneeFilter) => void;
};

export function AssigneeFilterBar({ members, currentDisplayName, value, onChange }: Props) {
  function toggleMine(checked: boolean) {
    if (checked) {
      onChange({
        mineOnly: true,
        selectedUserIds: [],
        includeUnassigned: false,
      });
    } else {
      onChange({
        ...value,
        mineOnly: false,
      });
    }
  }

  function toggleUnassigned(checked: boolean) {
    if (value.mineOnly) return;
    onChange({
      ...value,
      includeUnassigned: checked,
    });
  }

  function toggleUser(userId: string, checked: boolean) {
    if (value.mineOnly) return;
    const next = new Set(value.selectedUserIds);
    if (checked) {
      next.add(userId);
    } else {
      next.delete(userId);
    }
    onChange({
      ...value,
      selectedUserIds: Array.from(next),
    });
  }

  const disabled = value.mineOnly;

  return (
    <section className="rounded border border-jira-border bg-white p-3 shadow-card">
      <div className="text-xs font-semibold uppercase tracking-wide text-jira-muted">Assignee</div>
      <div className="mt-2 flex flex-col gap-2 text-sm text-jira-ink">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={value.mineOnly}
            onChange={(e) => toggleMine(e.target.checked)}
            className="rounded border-jira-border text-jira-primary focus:ring-jira-primary"
          />
          <span>
            Assigned to me
            {currentDisplayName ? (
              <span className="ml-1 text-xs text-jira-muted">({currentDisplayName})</span>
            ) : null}
          </span>
        </label>
        <label className={`flex items-center gap-2 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
          <input
            type="checkbox"
            disabled={disabled}
            checked={value.includeUnassigned}
            onChange={(e) => toggleUnassigned(e.target.checked)}
            className="rounded border-jira-border text-jira-primary focus:ring-jira-primary"
          />
          <span>Unassigned</span>
        </label>
        <div className="border-t border-jira-border pt-2">
          <div className="mb-1 text-xs text-jira-muted">Team members</div>
          <ul className="max-h-40 space-y-1 overflow-y-auto">
            {members.map((m) => (
              <li key={m.user_id}>
                <label
                  className={`flex items-center gap-2 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                >
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={value.selectedUserIds.includes(m.user_id)}
                    onChange={(e) => toggleUser(m.user_id, e.target.checked)}
                    className="rounded border-jira-border text-jira-primary focus:ring-jira-primary"
                  />
                  <span>{m.profiles?.display_name ?? m.user_id.slice(0, 8)}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
        {(value.mineOnly ||
          value.includeUnassigned ||
          value.selectedUserIds.length > 0) && (
          <button
            type="button"
            onClick={() => onChange(defaultAssigneeFilter)}
            className="self-start text-xs font-medium text-jira-primary hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>
    </section>
  );
}
