import { getAdminSession, logAuthEvent } from "../../../../lib/server/auth.js";
import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { adminLoginSchema } from "../../../../lib/server/validation/admin.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "admin-login", { limit: 7, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const { email, password } = parsed.data;

  if (!email) return Response.json({ error: "email_required" }, { status: 400 });

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data?.user) return Response.json({ error: "unauthorised" }, { status: 401 });
    const actor = await getAdminSession();
    if (!actor) {
      await supabase.auth.signOut();
      return Response.json({ error: "forbidden" }, { status: 403 });
    }
    await logAuthEvent(actor, "admin.login", request, { method: "supabase" });
    return Response.json({ ok: true, actor });
  } catch (err) {
    console.error("admin supabase login", err);
    return Response.json({ error: "database_error" }, { status: 500 });
  }
}
