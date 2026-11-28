import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "zw_admin";
const SIGNED = "zawelo-admin-v1";

function secret() {
  const value = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!value) throw new Error("ADMIN_PASSWORD is not configured.");
  return value;
}

export function adminToken() {
  return createHmac("sha256", secret()).update(SIGNED).digest("hex");
}

export function passwordMatches(candidate, expected) {
  const a = Buffer.from(String(candidate || ""));
  const b = Buffer.from(String(expected || ""));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function tokenMatches(candidate) {
  if (!candidate || typeof candidate !== "string") return false;
  const expected = Buffer.from(adminToken(), "hex");
  const actual = Buffer.from(candidate, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function isAdmin() {
  const store = await cookies();
  return tokenMatches(store.get(ADMIN_COOKIE)?.value);
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
