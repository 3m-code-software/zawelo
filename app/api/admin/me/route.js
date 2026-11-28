import { requireAdmin } from "../../../../lib/server/auth.js";
import { limitOrResponse } from "../../../../lib/server/security.js";

export const runtime = "nodejs";

export async function GET(request) {
  const limited = await limitOrResponse(request, "admin-me", { limit: 60, windowMs: 60_000 });
  if (limited) return limited;
  const { actor, error } = await requireAdmin(request, "viewer");
  if (error) return error;
  return Response.json({ actor });
}
