import { test, expect } from "@playwright/test";

test.describe.configure({ mode: "serial" });

test("booking lookup/cancel critical validation paths", async ({ request }) => {
  const badLookup = await request.post("/api/bookings/lookup", { data: { reference: "BAD", email: "x" } });
  expect(badLookup.status()).toBe(400);

  const missing = await request.post("/api/bookings/lookup", { data: { reference: "ZW-AAAAAA", email: "nobody@example.com" } });
  expect([404,429]).toContain(missing.status());

  const badCancel = await request.post("/api/bookings/cancel", { data: { reference: "BAD", email: "x" } });
  expect(badCancel.status()).toBe(400);
});

test("availability endpoint rejects invalid and accepts valid room slug", async ({ request }) => {
  const bad = await request.get("/api/availability?room=");
  expect(bad.status()).toBe(400);

  const ok = await request.get("/api/availability?room=rooms/tutankhamun");
  expect([200,429]).toContain(ok.status());
  if (ok.status() === 200) {
    const body = await ok.json();
    expect(Array.isArray(body.ranges)).toBeTruthy();
  }
});

test("admin role-protected endpoints reject anonymous access", async ({ request }) => {
  const paths = [
    ["GET", "/api/admin/me"],
    ["GET", "/api/admin/bookings"],
    ["PATCH", "/api/admin/bookings/ZW-NOTREAL"],
    ["GET", "/api/admin/team"],
    ["POST", "/api/admin/team"],
    ["GET", "/api/admin/audit"],
    ["GET", "/api/admin/catalog"],
    ["PATCH", "/api/admin/catalog"],
    ["GET", "/api/admin/reports"],
    ["GET", "/api/admin/bookings/ZW-NOTREAL/payment"],
    ["PATCH", "/api/admin/bookings/ZW-NOTREAL/payment"],
    ["POST", "/api/admin/bookings/ZW-NOTREAL/notify"],
  ];
  for (const [method, path] of paths) {
    const res = await request.fetch(path, { method, data: method.startsWith("P") ? {} : undefined });
    expect([400,401,403,429]).toContain(res.status());
  }
});

test("customer auth critical endpoints enforce validation/auth", async ({ request }) => {
  const claimNoAuth = await request.post("/api/auth/bookings/claim", { data: { reference: "ZW-AAAAAA", email: "a@b.com" } });
  expect([401,429]).toContain(claimNoAuth.status());

  const loginBad = await request.post("/api/auth/login", { data: { email: "bad", password: "x" } });
  expect([400,429]).toContain(loginBad.status());

  const resetBad = await request.post("/api/auth/reset-password", { data: { password: "short" } });
  expect([400,401,429]).toContain(resetBad.status());
});

test("booking create rejects invalid payload (no side effects expected)", async ({ request }) => {
  const res = await request.post("/api/bookings", { data: { kind: "room" } });
  expect([400,429]).toContain(res.status());
  if (res.status() === 400) {
    const body = await res.json();
    expect(body.error).toBeTruthy();
  }
});
