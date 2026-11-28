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
  try { const { cookies } = await import("next/headers"); (await cookies()).delete("zw_admin"); } catch {}
  if (actor) await logAuthEvent(actor, "admin.logout", request, { method: actor.source });
  return Response.json({ ok: true });
}
