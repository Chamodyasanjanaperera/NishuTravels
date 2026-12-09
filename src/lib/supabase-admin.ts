import {createClient, type SupabaseClient} from "@supabase/supabase-js";

export const TOUR_PHOTOS_BUCKET = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "tour-photos";

let cachedClient: SupabaseClient | null | undefined;

function readSupabaseUrl(): string {
  return (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
}

function readServiceRoleKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
}

export function isSupabaseConfigured(): boolean {
  const url = readSupabaseUrl();
  const key = readServiceRoleKey();
  return /^https:\/\/.+\.supabase\.co$/i.test(url) && key.length > 20;
}

/**
 * Server-only Supabase client using the service_role key.
 * Returns null when Supabase env vars are not configured so local JSON fallback works automatically.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (cachedClient !== undefined) return cachedClient;
  const url = readSupabaseUrl();
  const key = readServiceRoleKey();
  if (!url || !key || !isSupabaseConfigured()) {
    cachedClient = null;
    return null;
  }
  cachedClient = createClient(url, key, {
    auth: {persistSession: false, autoRefreshToken: false},
  });
  return cachedClient;
}
