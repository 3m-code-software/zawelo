import { cookies } from "next/headers";

import { ADMIN_COOKIE, adminCookieOptions, adminToken, passwordMatches } from "../../../../lib/server/auth.js";

export const runtime = "nodejs";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !passwordMatches(body.password, expected)) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }
  (await cookies()).set(ADMIN_COOKIE, adminToken(), adminCookieOptions());
  return Response.json({ ok: true });
}
