import { NextResponse } from "next/server";
import { releaseOpenIssuesFromSprint } from "@/lib/api/sprint-release";
import { getProjectForUser, requireSessionUser } from "@/lib/api/guards";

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
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const goal = typeof b.goal === "string" && b.goal.trim() ? b.goal.trim() : null;
  const start_date = typeof b.start_date === "string" && b.start_date ? b.start_date : null;
  const end_date = typeof b.end_date === "string" && b.end_date ? b.end_date : null;
  const state = typeof b.state === "string" ? b.state : "planned";

  if (state !== "planned" && state !== "active" && state !== "completed") {
    return NextResponse.json({ error: "Invalid state" }, { status: 400 });
  }

  const now = new Date().toISOString();

  if (state === "active") {
    const { data: activesToClose } = await session.service
      .from("sprints")
      .select("id")
      .eq("project_id", ctx.project.id)
      .eq("state", "active");

    await session.service
      .from("sprints")
      .update({ state: "completed", updated_at: now })
      .eq("project_id", ctx.project.id)
      .eq("state", "active");

    for (const row of activesToClose ?? []) {
      try {
        await releaseOpenIssuesFromSprint(session.service, row.id);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Could not move open issues to backlog";
        return NextResponse.json({ error: message }, { status: 500 });
      }
    }
  }

  const { data: sprint, error } = await session.service
    .from("sprints")
    .insert({
      project_id: ctx.project.id,
      name,
      goal,
      start_date,
      end_date,
      state,
      updated_at: now,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ sprint }, { status: 201 });
}
