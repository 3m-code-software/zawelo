import { isAdmin } from "../../../../../lib/server/auth.js";
import { setBookingStatus } from "../../../../../lib/server/bookings.js";

export const runtime = "nodejs";

export async function PATCH(request, context) {
  if (!(await isAdmin())) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }
  const { reference } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const result = await setBookingStatus(reference, body.status, body.note, "updated to " + body.status);
  if (result.error) {
    const status = result.error === "not_found" ? 404 : result.error === "invalid_status" ? 400 : 500;
    return Response.json({ error: result.error }, { status });
  }
  return Response.json({ booking: result.booking });
}
