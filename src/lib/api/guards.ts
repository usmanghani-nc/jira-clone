import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSessionUser } from "@/lib/api/session";
import { createServiceSupabaseClient } from "@/lib/supabase/service-client";

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null as null,
      service: null as null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return {
    user,
    service: createServiceSupabaseClient(),
    error: null as null,
  };
}

export type ProjectContext = {
  project: {
    id: string;
    key: string;
    name: string;
    description: string | null;
    created_by: string;
  };
  role: "admin" | "member";
};

export async function getProjectForUser(
  service: SupabaseClient,
  projectKey: string,
  userId: string
): Promise<ProjectContext | null> {
  const key = projectKey.toUpperCase();
  const { data: project, error: pErr } = await service
    .from("projects")
    .select("id, key, name, description, created_by")
    .eq("key", key)
    .maybeSingle();

  if (pErr || !project) {
    return null;
  }

  const { data: member, error: mErr } = await service
    .from("project_members")
    .select("role")
    .eq("project_id", project.id)
    .eq("user_id", userId)
    .maybeSingle();

  if (mErr || !member) {
    return null;
  }

  return {
    project,
    role: member.role as "admin" | "member",
  };
}

export function requireAdmin(ctx: ProjectContext | null) {
  if (!ctx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}
