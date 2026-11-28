import { getCustomerSession } from "../../../../lib/server/customer-auth.js";

export const runtime = "nodejs";
export async function GET() {
  const customer = await getCustomerSession();
  return Response.json({ customer });
}
