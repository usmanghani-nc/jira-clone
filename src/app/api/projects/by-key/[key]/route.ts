import { NextResponse } from "next/server";
import { getProjectForUser, requireAdmin, requireSessionUser } from "@/lib/api/guards";

type Params = { params: { key: string } };

export async function GET(_request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const ctx = await getProjectForUser(session.service, params.key, session.user.id);
  if (!ctx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ project: ctx.project, role: ctx.role });
}

export async function PATCH(request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const ctx = await getProjectForUser(session.service, params.key, session.user.id);
  const forbidden = requireAdmin(ctx);
  if (forbidden) return forbidden;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name =
    typeof body === "object" && body && "name" in body ? String((body as { name: unknown }).name) : undefined;
  const description =
    typeof body === "object" && body && "description" in body
      ? (body as { description: unknown }).description
      : undefined;

  const patch: Record<string, string | null> = {
    updated_at: new Date().toISOString(),
  };

  if (name !== undefined) {
    if (!name.trim()) {
      return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
    }
    patch.name = name.trim();
  }

  if (description !== undefined) {
    patch.description = description === null || description === "" ? null : String(description);
  }

  const { data, error } = await session.service
    .from("projects")
    .update(patch)
    .eq("id", ctx!.project.id)
    .select("id, key, name, description, created_at, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ project: data });
}
