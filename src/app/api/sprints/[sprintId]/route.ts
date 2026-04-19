import { NextResponse } from "next/server";
import { releaseOpenIssuesFromSprint } from "@/lib/api/sprint-release";
import { getProjectForUser, requireSessionUser } from "@/lib/api/guards";

type Params = { params: { sprintId: string } };

export async function PATCH(request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const { data: sprint, error: sErr } = await session.service
    .from("sprints")
    .select("id, project_id, state")
    .eq("id", params.sprintId)
    .maybeSingle();

  if (sErr || !sprint) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: project, error: pErr } = await session.service
    .from("projects")
    .select("key")
    .eq("id", sprint.project_id)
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

  if ("name" in b) {
    const name = typeof b.name === "string" ? b.name.trim() : "";
    if (!name) return NextResponse.json({ error: "name cannot be empty" }, { status: 400 });
    patch.name = name;
  }

  if ("goal" in b) {
    patch.goal = b.goal === null || b.goal === "" ? null : String(b.goal);
  }

  if ("start_date" in b) {
    patch.start_date = b.start_date === null || b.start_date === "" ? null : String(b.start_date);
  }

  if ("end_date" in b) {
    patch.end_date = b.end_date === null || b.end_date === "" ? null : String(b.end_date);
  }

  if ("state" in b) {
    const state = String(b.state);
    if (state !== "planned" && state !== "active" && state !== "completed") {
      return NextResponse.json({ error: "Invalid state" }, { status: 400 });
    }
    patch.state = state;

    if (state === "active") {
      const now = new Date().toISOString();
      const { data: closingOthers } = await session.service
        .from("sprints")
        .select("id")
        .eq("project_id", sprint.project_id)
        .eq("state", "active")
        .neq("id", sprint.id);

      await session.service
        .from("sprints")
        .update({ state: "completed", updated_at: now })
        .eq("project_id", sprint.project_id)
        .eq("state", "active")
        .neq("id", sprint.id);

      for (const row of closingOthers ?? []) {
        try {
          await releaseOpenIssuesFromSprint(session.service, row.id);
        } catch (e) {
          const message = e instanceof Error ? e.message : "Could not move open issues to backlog";
          return NextResponse.json({ error: message }, { status: 500 });
        }
      }
    }
  }

  const { data: updated, error } = await session.service
    .from("sprints")
    .update(patch)
    .eq("id", params.sprintId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const markingCompleted = "state" in b && String(b.state) === "completed";
  if (markingCompleted) {
    try {
      await releaseOpenIssuesFromSprint(session.service, params.sprintId);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not move open issues to backlog";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  return NextResponse.json({ sprint: updated });
}
