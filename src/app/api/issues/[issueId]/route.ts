import { NextResponse } from "next/server";
import { getProjectForUser, requireSessionUser } from "@/lib/api/guards";
import type { IssuePriority, IssueStatus, IssueType } from "@/types/database";

const TYPES: IssueType[] = ["epic", "story", "task", "bug", "subtask"];
const STATUSES: IssueStatus[] = ["todo", "in_progress", "done"];
const PRIORITIES: IssuePriority[] = ["lowest", "low", "medium", "high", "highest"];

type Params = { params: { issueId: string } };

export async function PATCH(request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const { data: existing, error: e0 } = await session.service
    .from("issues")
    .select("id, project_id")
    .eq("id", params.issueId)
    .maybeSingle();

  if (e0 || !existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: project, error: pErr } = await session.service
    .from("projects")
    .select("key")
    .eq("id", existing.project_id)
    .single();

  if (pErr || !project) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ctx = await getProjectForUser(session.service, project.key, session.user.id);
  if (!ctx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if ("summary" in b) {
    const summary = typeof b.summary === "string" ? b.summary.trim() : "";
    if (!summary) return NextResponse.json({ error: "summary cannot be empty" }, { status: 400 });
    patch.summary = summary;
  }

  if ("description" in b) {
    patch.description =
      b.description === null || b.description === ""
        ? null
        : String(b.description);
  }

  if ("type" in b) {
    const type = b.type as IssueType;
    if (!TYPES.includes(type)) return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    patch.type = type;
  }

  if ("status" in b) {
    const status = b.status as IssueStatus;
    if (!STATUSES.includes(status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    patch.status = status;
  }

  if ("priority" in b) {
    const priority = b.priority as IssuePriority;
    if (!PRIORITIES.includes(priority)) {
      return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
    }
    patch.priority = priority;
  }

  if ("assignee_id" in b) {
    patch.assignee_id =
      b.assignee_id === null || b.assignee_id === "" ? null : String(b.assignee_id);
  }

  if ("epic_id" in b) {
    patch.epic_id = b.epic_id === null || b.epic_id === "" ? null : String(b.epic_id);
  }

  if ("sprint_id" in b) {
    patch.sprint_id = b.sprint_id === null || b.sprint_id === "" ? null : String(b.sprint_id);
  }

  if ("story_points" in b) {
    if (b.story_points === null || b.story_points === "") {
      patch.story_points = null;
    } else {
      const n = Number(b.story_points);
      if (!Number.isFinite(n)) {
        return NextResponse.json({ error: "Invalid story_points" }, { status: 400 });
      }
      patch.story_points = n;
    }
  }

  if ("position" in b) {
    const n = Number(b.position);
    if (!Number.isFinite(n)) {
      return NextResponse.json({ error: "Invalid position" }, { status: 400 });
    }
    patch.position = Math.trunc(n);
  }

  const { data: issue, error } = await session.service
    .from("issues")
    .update(patch)
    .eq("id", params.issueId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ issue });
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const { data: existing, error: e0 } = await session.service
    .from("issues")
    .select("id, project_id")
    .eq("id", params.issueId)
    .maybeSingle();

  if (e0 || !existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: project, error: pErr } = await session.service
    .from("projects")
    .select("key")
    .eq("id", existing.project_id)
    .single();

  if (pErr || !project) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ctx = await getProjectForUser(session.service, project.key, session.user.id);
  if (!ctx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { error } = await session.service.from("issues").delete().eq("id", params.issueId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
