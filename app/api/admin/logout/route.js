import { cookies } from "next/headers";

import { ADMIN_COOKIE, getAdminSession, logAuthEvent } from "../../../../lib/server/auth.js";
import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";

export const runtime = "nodejs";

export async function POST(request) {
  const actor = await getAdminSession();
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {}
  try { (await cookies()).delete(ADMIN_COOKIE); } catch {}
  if (actor) await logAuthEvent(actor, "admin.logout", request, { method: actor.source });
  return Response.json({ ok: true });
}
