import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { resetPasswordSchema } from "../../../../lib/server/validation/auth.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-reset", { limit: 7, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorised" }, { status: 401 });
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return Response.json({ error: "reset_failed" }, { status: 400 });
  return Response.json({ ok: true });
}
