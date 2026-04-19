import { NextResponse } from "next/server";
import { getProjectForUser, requireSessionUser } from "@/lib/api/guards";

type Params = { params: { key: string } };

export async function POST(request: Request, { params }: Params) {
  const session = await requireSessionUser();
  if (session.error) return session.error;

  const ctx = await getProjectForUser(session.service, params.key, session.user.id);
  if (!ctx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email =
    typeof body === "object" && body && "email" in body
      ? String((body as { email: unknown }).email).trim().toLowerCase()
      : "";

  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const { data: userId, error: lookupError } = await session.service.rpc("find_user_id_by_email", {
    target_email: email,
  });

  if (lookupError || !userId) {
    return NextResponse.json({ error: "User not found for that email" }, { status: 404 });
  }

  const resolvedId = typeof userId === "string" ? userId : String(userId);

  const { data: existingProfile } = await session.service.from("profiles").select("id").eq("id", resolvedId).maybeSingle();
  if (!existingProfile) {
    const { error: pe } = await session.service.from("profiles").insert({
      id: resolvedId,
      display_name: email.split("@")[0] || "Teammate",
    });
    if (pe) {
      return NextResponse.json({ error: pe.message }, { status: 500 });
    }
  }

  const { data: existing } = await session.service
    .from("project_members")
    .select("user_id")
    .eq("project_id", ctx.project.id)
    .eq("user_id", resolvedId)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ error: "User is already a member" }, { status: 409 });
  }

  const role =
    typeof body === "object" && body && "role" in body && (body as { role: string }).role === "admin"
      ? "admin"
      : "member";

  const { error } = await session.service.from("project_members").insert({
    project_id: ctx.project.id,
    user_id: resolvedId,
    role,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, user_id: resolvedId, role }, { status: 201 });
}
