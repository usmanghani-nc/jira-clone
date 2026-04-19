import { NextResponse } from "next/server";
import { getProjectForUser, requireSessionUser } from "@/lib/api/guards";

type Params = { params: { issueId: string } };

export async function POST(request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const { data: issue, error: iErr } = await session.service
    .from("issues")
    .select("id, project_id")
    .eq("id", params.issueId)
    .maybeSingle();

  if (iErr || !issue) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: project, error: pErr } = await session.service
    .from("projects")
    .select("key")
    .eq("id", issue.project_id)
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
  const text = typeof b.body === "string" ? b.body.trim() : "";
  if (!text) {
    return NextResponse.json({ error: "body is required" }, { status: 400 });
  }

  const { data: comment, error } = await session.service
    .from("issue_comments")
    .insert({
      issue_id: issue.id,
      author_id: session.user.id,
      body: text,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ comment }, { status: 201 });
}
