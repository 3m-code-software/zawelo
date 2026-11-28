import { createSupabaseServerClient } from "../../../../lib/server/supabase/server.js";
import { assertSameOrigin, limitOrResponse } from "../../../../lib/server/security.js";
import { forgotPasswordSchema } from "../../../../lib/server/validation/auth.js";
import { zodError } from "../../../../lib/server/validation/common.js";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const limited = await limitOrResponse(request, "auth-forgot", { limit: 5, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;
  let body; try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return Response.json(zodError(parsed.error), { status: 400 });
  const { email, locale } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const origin = new URL(request.url).origin;
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/${locale}/account/reset-password` });
  return Response.json({ ok: true }); // do not leak account existence
}
