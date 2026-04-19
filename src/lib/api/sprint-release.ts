import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Jira-style: when a sprint ends, open work (not Done) leaves the sprint and returns to the backlog.
 * Done issues stay linked to the completed sprint for a simple history signal.
 */
export async function releaseOpenIssuesFromSprint(service: SupabaseClient, sprintId: string) {
  const now = new Date().toISOString();
  const { error } = await service
    .from("issues")
    .update({ sprint_id: null, updated_at: now })
    .eq("sprint_id", sprintId)
    .neq("status", "done");

  if (error) {
    throw new Error(error.message);
  }
}
