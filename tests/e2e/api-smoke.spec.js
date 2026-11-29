import { test, expect } from "@playwright/test";

test("availability rejects missing room", async ({ request }) => {
  const r = await request.get("/api/availability");
  expect(r.status()).toBe(400);
  const body = await r.json();
  expect(body.error).toBe("invalid_input");
});

test("booking lookup validates input", async ({ request }) => {
  const r = await request.post("/api/bookings/lookup", { data: { reference: "bad", email: "bad" } });
  expect(r.status()).toBe(400);
  const body = await r.json();
  expect(body.error).toBe("invalid_input");
});

test("booking cancel validates input", async ({ request }) => {
  const r = await request.post("/api/bookings/cancel", { data: {} });
  expect(r.status()).toBe(400);
});

test("admin login validates input", async ({ request }) => {
  const r = await request.post("/api/admin/login", { data: { password: "" } });
  expect([400,429]).toContain(r.status());
});

test("admin endpoints require auth", async ({ request }) => {
  for (const path of ["/api/admin/me", "/api/admin/bookings", "/api/admin/audit", "/api/admin/team", "/api/admin/catalog"]) {
    const r = await request.get(path);
    expect([401,403,429]).toContain(r.status());
  }
});

test("customer auth endpoints validate input", async ({ request }) => {
  const signup = await request.post("/api/auth/signup", { data: { email: "bad" } });
  expect([400,429]).toContain(signup.status());
  const login = await request.post("/api/auth/login", { data: { email: "bad", password: "" } });
  expect([400,429]).toContain(login.status());
  const forgot = await request.post("/api/auth/forgot-password", { data: { email: "bad" } });
  expect([400,429]).toContain(forgot.status());
});

test("customer protected endpoints require auth", async ({ request }) => {
  // /api/auth/me intentionally returns { customer: null } for anonymous visitors.
  const me = await request.get("/api/auth/me");
  expect([200,429]).toContain(me.status());
  if (me.status() === 200) expect((await me.json()).customer).toBeFalsy();
  for (const [method, path] of [["GET","/api/auth/bookings"],["PATCH","/api/auth/profile"],["GET","/api/auth/profile/passport"]]) {
    const r = await request.fetch(path, { method, data: method==="PATCH"?{}:undefined });
    expect([401,403,429]).toContain(r.status());
  }
});

test("admin mutation endpoints require auth/origin-safe behavior", async ({ request }) => {
  const r = await request.patch("/api/admin/bookings/ZW-NOTREAL", { data: { status: "confirmed" } });
  expect([401,403,404,429]).toContain(r.status());
});

test("booking payment and QR endpoints validate input", async ({ request }) => {
  const payment = await request.get("/api/bookings/ZW-NOTREAL/payment?email=bad");
  expect([400,404,429]).toContain(payment.status());
  const qr = await request.get("/api/bookings/ZW-NOTREAL/qr?email=bad");
  expect([400,404,429]).toContain(qr.status());
});

test("admin payments, notifications and reports require auth", async ({ request }) => {
  for (const path of ["/api/admin/reports", "/api/admin/bookings/ZW-NOTREAL/payment"]) {
    const r = await request.get(path);
    expect([401,403,404,429]).toContain(r.status());
  }
  const notify = await request.post("/api/admin/bookings/ZW-NOTREAL/notify", { data: { channel: "email" } });
  expect([401,403,404,429]).toContain(notify.status());
});

test("admin catalog endpoints require admin auth", async ({ request }) => {
  const get = await request.get("/api/admin/catalog");
  expect([401,403,429]).toContain(get.status());
  const patch = await request.patch("/api/admin/catalog", { data: { slug: "rooms/tutankhamun", kind: "room", price: 1 } });
  expect([401,403,429]).toContain(patch.status());
});
