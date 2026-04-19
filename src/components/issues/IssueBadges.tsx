import type { IssuePriority, IssueStatus, IssueType } from "@/types/database";

const typeLabels: Record<IssueType, string> = {
  epic: "Epic",
  story: "Story",
  task: "Task",
  bug: "Bug",
  subtask: "Sub-task",
};

const statusLabels: Record<IssueStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const priorityLabels: Record<IssuePriority, string> = {
  lowest: "Lowest",
  low: "Low",
  medium: "Medium",
  high: "High",
  highest: "Highest",
};

export function TypeBadge({ type }: { type: IssueType }) {
  const colors: Record<IssueType, string> = {
    epic: "bg-purple-100 text-purple-800",
    story: "bg-green-100 text-green-800",
    task: "bg-blue-100 text-blue-800",
    bug: "bg-red-100 text-red-800",
    subtask: "bg-gray-100 text-gray-800",
  };
  return (
    <span className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold ${colors[type]}`}>
      {typeLabels[type]}
    </span>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  const colors: Record<IssueStatus, string> = {
    todo: "bg-gray-100 text-gray-800",
    in_progress: "bg-blue-100 text-blue-800",
    done: "bg-green-100 text-green-800",
  };
  return (
    <span className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold ${colors[status]}`}>
      {statusLabels[status]}
    </span>
  );
}

export function PriorityLozenge({ priority }: { priority: IssuePriority }) {
  const map: Record<IssuePriority, string> = {
    lowest: "bg-slate-100 text-slate-700",
    low: "bg-blue-50 text-blue-800",
    medium: "bg-yellow-50 text-yellow-900",
    high: "bg-orange-50 text-orange-900",
    highest: "bg-red-50 text-red-900",
  };
  return (
    <span className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold ${map[priority]}`}>
      {priorityLabels[priority]}
    </span>
  );
}
