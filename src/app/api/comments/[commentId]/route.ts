import { NextResponse } from "next/server";
import { getProjectForUser, requireSessionUser } from "@/lib/api/guards";

type Params = { params: { commentId: string } };

export async function PATCH(request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const { data: comment, error: cErr } = await session.service
    .from("issue_comments")
    .select("id, author_id, issue_id")
    .eq("id", params.commentId)
    .maybeSingle();

  if (cErr || !comment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: issue, error: iErr } = await session.service
    .from("issues")
    .select("project_id")
    .eq("id", comment.issue_id)
    .single();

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

  const isAuthor = comment.author_id === session.user.id;
  if (!isAuthor && ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
    return NextResponse.json({ error: "body cannot be empty" }, { status: 400 });
  }

  const { data: updated, error } = await session.service
    .from("issue_comments")
    .update({
      body: text,
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.commentId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ comment: updated });
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const { data: comment, error: cErr } = await session.service
    .from("issue_comments")
    .select("id, author_id, issue_id")
    .eq("id", params.commentId)
    .maybeSingle();

  if (cErr || !comment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: issue, error: iErr } = await session.service
    .from("issues")
    .select("project_id")
    .eq("id", comment.issue_id)
    .single();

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

  const isAuthor = comment.author_id === session.user.id;
  if (!isAuthor && ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error } = await session.service.from("issue_comments").delete().eq("id", params.commentId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
