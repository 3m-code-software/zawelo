import QRCode from "qrcode";

import { normalizeEmail, normalizeReference } from "../../../../../lib/server/booking-input.js";
import { getBookingWithPayment } from "../../../../../lib/server/payments.js";
import { limitOrResponse } from "../../../../../lib/server/security.js";
import { bookingLookupSchema } from "../../../../../lib/server/validation/booking.js";

export const runtime = "nodejs";

export async function GET(request, context) {
  const limited = await limitOrResponse(request, "booking-qr", { limit: 40, windowMs: 60_000 });
  if (limited) return limited;
  const { reference: pathReference } = await context.params;
  const url = new URL(request.url);
  const parsed = bookingLookupSchema.safeParse({
    reference: pathReference,
    email: url.searchParams.get("email") || "",
  });
  if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
  const reference = normalizeReference(parsed.data.reference);
  const email = normalizeEmail(parsed.data.email);

  try {
    const found = await getBookingWithPayment(reference, email);
    if (found.error) return Response.json({ error: found.error }, { status: 404 });
    const site = String(process.env.NEXT_PUBLIC_SITE_URL || "https://zawelo.vercel.app").replace(/\/$/, "");
    const locale = String(found.raw.locale || "ar");
    const manageUrl = `${site}/${locale}/my-booking?reference=${encodeURIComponent(reference)}`;
    const svg = await QRCode.toString(manageUrl, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 1,
      width: 240,
      color: { dark: "#1f1a2d", light: "#ffffff" },
    });
    return new Response(svg, {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    console.error("booking qr failed", error);
    return Response.json({ error: "qr_failed" }, { status: 500 });
  }
}
