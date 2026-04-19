import { createClient } from "@supabase/supabase-js";
import {
  PLACEHOLDER_SUPABASE_SERVICE_ROLE_KEY,
  PLACEHOLDER_SUPABASE_URL,
} from "@/lib/supabase/defaults";

export function createServiceSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || PLACEHOLDER_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || PLACEHOLDER_SUPABASE_SERVICE_ROLE_KEY;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
