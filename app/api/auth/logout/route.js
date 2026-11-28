import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin } from "../../../../lib/server/security.js";

export const runtime = "nodejs";
export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  try { const supabase = await createSupabaseServerClient(); await supabase.auth.signOut(); } catch {}
  return Response.json({ ok: true });
}
