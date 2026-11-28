import { requireAdmin } from "../../../../lib/server/auth.js";
import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin } from "../../../../lib/server/security.js";
import { logAuthEvent } from "../../../../lib/server/auth.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const actor = await requireAdmin(request, "viewer").then(r => r.actor).catch(() => null);
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {}
  if (actor) await logAuthEvent(actor, "admin.logout", request, { method: "supabase" });
  return Response.json({ ok: true });
}
