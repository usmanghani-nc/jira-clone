import { NextResponse } from "next/server";
import { getProjectForUser, requireSessionUser } from "@/lib/api/guards";
import type { IssuePriority, IssueStatus, IssueType } from "@/types/database";

const TYPES: IssueType[] = ["epic", "story", "task", "bug", "subtask"];
const STATUSES: IssueStatus[] = ["todo", "in_progress", "done"];
const PRIORITIES: IssuePriority[] = ["lowest", "low", "medium", "high", "highest"];

type Params = { params: { key: string } };

export async function POST(request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const ctx = await getProjectForUser(session.service, params.key, session.user.id);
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
  const summary = typeof b.summary === "string" ? b.summary.trim() : "";
  if (!summary) {
    return NextResponse.json({ error: "summary is required" }, { status: 400 });
  }

  const type = (typeof b.type === "string" ? b.type : "task") as IssueType;
  if (!TYPES.includes(type)) {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  const status = (typeof b.status === "string" ? b.status : "todo") as IssueStatus;
  if (!STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const priority = (typeof b.priority === "string" ? b.priority : "medium") as IssuePriority;
  if (!PRIORITIES.includes(priority)) {
    return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
  }

  const description =
    typeof b.description === "string" && b.description.trim() ? b.description : null;
  const assignee_id = typeof b.assignee_id === "string" && b.assignee_id ? b.assignee_id : null;
  const epic_id = typeof b.epic_id === "string" && b.epic_id ? b.epic_id : null;
  const sprint_id = typeof b.sprint_id === "string" && b.sprint_id ? b.sprint_id : null;

  let story_points: number | null = null;
  if (b.story_points !== undefined && b.story_points !== null) {
    const n = Number(b.story_points);
    if (!Number.isFinite(n)) {
      return NextResponse.json({ error: "Invalid story_points" }, { status: 400 });
    }
    story_points = n;
  }

  const { data: nextNumber, error: nErr } = await session.service.rpc("allocate_issue_number", {
    p_project: ctx.project.id,
  });

  if (nErr || nextNumber === null || nextNumber === undefined) {
    return NextResponse.json({ error: nErr?.message ?? "Could not allocate issue number" }, { status: 500 });
  }

  const number = typeof nextNumber === "number" ? nextNumber : Number(nextNumber);

  const { data: issue, error: iErr } = await session.service
    .from("issues")
    .insert({
      project_id: ctx.project.id,
      number,
      summary,
      description,
      type,
      status,
      priority,
      reporter_id: session.user.id,
      assignee_id,
      epic_id,
      sprint_id,
      story_points,
    })
    .select("*")
    .single();

  if (iErr) {
    return NextResponse.json({ error: iErr.message }, { status: 500 });
  }

  return NextResponse.json({ issue }, { status: 201 });
}
