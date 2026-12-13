import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && key);

/** Uses the public key; Row Level Security decides what each user may do. */
export function createSupabase(persistSession: boolean) {
  return url && key ? createClient(url, key, { auth: { persistSession, autoRefreshToken: persistSession } }) : null;
}

let browser: ReturnType<typeof createSupabase> = null;
export const browserSupabase = () => (browser ??= createSupabase(true));
