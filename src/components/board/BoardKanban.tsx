"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { PriorityLozenge, TypeBadge } from "@/components/issues/IssueBadges";
import { formatIssueKey } from "@/lib/issue-ref";
import type { IssueRow, IssueStatus } from "@/types/database";
import type { MemberOption } from "@/components/issues/AssigneeFilterBar";

const columns: { status: IssueStatus; title: string }[] = [
  { status: "todo", title: "To Do" },
  { status: "in_progress", title: "In Progress" },
  { status: "done", title: "Done" },
];

function columnDroppableId(status: IssueStatus) {
  return `board-col-${status}`;
}

function parseColumnId(id: string | undefined | null): IssueStatus | null {
  if (!id || !id.startsWith("board-col-")) return null;
  const s = id.replace("board-col-", "") as IssueStatus;
  if (s === "todo" || s === "in_progress" || s === "done") return s;
  return null;
}

function IssueCardBody({
  issue,
  projectKey,
  members,
  listeners,
  attributes,
  dragHandleRef,
}: {
  issue: IssueRow;
  projectKey: string;
  members: MemberOption[];
  listeners?: DraggableSyntheticListeners;
  attributes?: DraggableAttributes;
  dragHandleRef?: (node: HTMLElement | null) => void;
}) {
  const key = projectKey.toUpperCase();
  return (
    <>
      <div className="flex items-start gap-2">
        {dragHandleRef ? (
          <button
            type="button"
            ref={dragHandleRef}
            {...(attributes ?? {})}
            {...(listeners ?? {})}
            className="mt-0.5 shrink-0 cursor-grab touch-none rounded border border-transparent px-0.5 text-jira-muted hover:border-jira-border hover:bg-jira-hover active:cursor-grabbing"
            aria-label="Drag to move card"
          >
            <span className="block select-none text-xs leading-none tracking-tighter">⋮⋮</span>
          </button>
        ) : (
          <div className="mt-0.5 w-5 shrink-0" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <TypeBadge type={issue.type} />
            <PriorityLozenge priority={issue.priority} />
          </div>
          <Link
            href={`/projects/${key}/issue/${formatIssueKey(key, issue.number)}`}
            className="mt-1 block font-medium text-jira-primary hover:underline"
          >
            {formatIssueKey(key, issue.number)}
          </Link>
          <p className="mt-1 text-sm text-jira-ink">{issue.summary}</p>
          <p className="mt-1 text-xs text-jira-muted">
            {issue.assignee_id
              ? `Assignee: ${members.find((m) => m.user_id === issue.assignee_id)?.profiles?.display_name ?? "Member"}`
              : "Unassigned"}
          </p>
        </div>
      </div>
    </>
  );
}

function DraggableIssueCard({
  issue,
  projectKey,
  members,
  onMoveClick,
}: {
  issue: IssueRow;
  projectKey: string;
  members: MemberOption[];
  onMoveClick: (issueId: string, status: IssueStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({
    id: issue.id,
    data: { type: "issue" as const, issue },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
    transition: isDragging ? undefined : "opacity 150ms ease",
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className="rounded border border-jira-border bg-white p-3 shadow-card will-change-transform"
    >
      <IssueCardBody
        issue={issue}
        projectKey={projectKey}
        members={members}
        dragHandleRef={setActivatorNodeRef}
        listeners={listeners}
        attributes={attributes}
      />
      <div className="mt-2 flex flex-wrap gap-1 pl-7">
        {columns
          .filter((c) => c.status !== issue.status)
          .map((c) => (
            <button
              key={c.status}
              type="button"
              onClick={() => onMoveClick(issue.id, c.status)}
              className="rounded border border-jira-border bg-jira-canvas px-2 py-1 text-[11px] font-medium text-jira-ink hover:bg-jira-hover"
            >
              → {c.title}
            </button>
          ))}
      </div>
    </article>
  );
}

function DroppableColumn({
  status,
  title,
  countLabel,
  children,
}: {
  status: IssueStatus;
  title: string;
  countLabel: string;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: columnDroppableId(status),
    data: { type: "column", status },
  });

  return (
    <section
      ref={setNodeRef}
      className={`rounded border bg-jira-sidebar transition-[box-shadow,background-color] duration-200 ease-out ${
        isOver ? "border-jira-primary shadow-[0_0_0_2px_rgba(0,82,204,0.25)]" : "border-jira-border"
      }`}
    >
      <header className="border-b border-jira-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-jira-muted">
        {title} <span className="text-jira-ink">({countLabel})</span>
      </header>
      <div className="min-h-[120px] space-y-2 p-2">{children}</div>
    </section>
  );
}

type Props = {
  projectKey: string;
  members: MemberOption[];
  filteredIssues: IssueRow[];
  allIssues: IssueRow[];
  assigneeFilterActive: boolean;
  onStatusChange: (issueId: string, status: IssueStatus) => void | Promise<void>;
};

export function BoardKanban({
  projectKey,
  members,
  filteredIssues,
  allIssues,
  assigneeFilterActive,
  onStatusChange,
}: Props) {
  const [activeIssue, setActiveIssue] = useState<IssueRow | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  function handleDragStart(event: DragStartEvent) {
    const id = event.active.id as string;
    const issue = filteredIssues.find((i) => i.id === id);
    setActiveIssue(issue ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveIssue(null);
    const { active, over } = event;
    if (!over) return;
    const issueId = active.id as string;
    const nextStatus = parseColumnId(String(over.id));
    if (!nextStatus) return;
    const issue = filteredIssues.find((i) => i.id === issueId);
    if (!issue || issue.status === nextStatus) return;
    void onStatusChange(issueId, nextStatus);
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="grid gap-3 md:grid-cols-3">
        {columns.map((col) => {
          const inCol = filteredIssues.filter((i) => i.status === col.status);
          const totalInCol = allIssues.filter((i) => i.status === col.status).length;
          const countLabel =
            assigneeFilterActive && inCol.length !== totalInCol
              ? `${inCol.length} / ${totalInCol}`
              : String(inCol.length);

          return (
            <DroppableColumn key={col.status} status={col.status} title={col.title} countLabel={countLabel}>
              {inCol.map((issue) => (
                <DraggableIssueCard
                  key={issue.id}
                  issue={issue}
                  projectKey={projectKey}
                  members={members}
                  onMoveClick={(id, status) => void onStatusChange(id, status)}
                />
              ))}
            </DroppableColumn>
          );
        })}
      </div>

      <DragOverlay
        dropAnimation={{
          duration: 220,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {activeIssue ? (
          <div className="w-[min(100vw-2rem,320px)] rotate-1 cursor-grabbing rounded border border-jira-border bg-white p-3 shadow-[0_12px_28px_rgba(9,30,66,0.25)]">
            <IssueCardBody issue={activeIssue} projectKey={projectKey} members={members} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
