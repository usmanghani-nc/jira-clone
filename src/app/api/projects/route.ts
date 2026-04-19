import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/api/session";
import { createServiceSupabaseClient } from "@/lib/supabase/service-client";

const KEY_RE = /^[A-Z][A-Z0-9]{1,9}$/;

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = createServiceSupabaseClient();
  const { data, error } = await service
    .from("project_members")
    .select("role, projects (id, key, name, description, created_at, updated_at)")
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  type ProjectRow = {
    id: string;
    key: string;
    name: string;
    description: string | null;
    created_at: string;
    updated_at: string;
  };

  const projects =
    data
      ?.map((row) => {
        const raw = row.projects as unknown;
        const p = (Array.isArray(raw) ? raw[0] : raw) as ProjectRow | null | undefined;
        if (!p) return null;
        return { ...p, role: row.role };
      })
      .filter(Boolean) ?? [];

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const keyRaw = typeof body === "object" && body && "key" in body ? String((body as { key: unknown }).key) : "";
  const name = typeof body === "object" && body && "name" in body ? String((body as { name: unknown }).name) : "";
  const description =
    typeof body === "object" && body && "description" in body
      ? String((body as { description: unknown }).description)
      : "";

  const key = keyRaw.trim().toUpperCase();
  if (!KEY_RE.test(key)) {
    return NextResponse.json(
      { error: "Project key must be 2–10 characters: start with a letter, then letters or digits (A–Z, 0–9)." },
      { status: 400 }
    );
  }
  if (!name.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  const service = createServiceSupabaseClient();

  const { data: project, error: pErr } = await service
    .from("projects")
    .insert({
      key,
      name: name.trim(),
      description: description.trim() ? description.trim() : null,
      created_by: user.id,
    })
    .select("id, key, name, description, created_at, updated_at")
    .single();

  if (pErr) {
    const status = pErr.code === "23505" ? 409 : 500;
    return NextResponse.json({ error: pErr.message }, { status });
  }

  const { error: mErr } = await service.from("project_members").insert({
    project_id: project.id,
    user_id: user.id,
    role: "admin",
  });

  if (mErr) {
    await service.from("projects").delete().eq("id", project.id);
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  const { error: cErr } = await service.from("project_issue_counters").insert({
    project_id: project.id,
    next_number: 0,
  });

  if (cErr) {
    return NextResponse.json({ error: cErr.message }, { status: 500 });
  }

  return NextResponse.json({ project: { ...project, role: "admin" as const } }, { status: 201 });
}
