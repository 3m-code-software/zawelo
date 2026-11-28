import { requireAdmin } from "../../../../lib/server/auth.js";

export const runtime = "nodejs";

export async function GET(request) {
  const { actor, error } = await requireAdmin(request, "viewer");
  if (error) return error;
  return Response.json({ actor });
}

