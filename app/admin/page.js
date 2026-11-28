import Script from "next/script";

import { isAdmin } from "../../lib/server/auth.js";
import "./admin.css";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAdmin();
  return (
    <main id="admin-root" data-authed={authed ? "1" : "0"}>
      {authed ? (
        <>
          <header className="ad-head">
            <div>
              <span className="ad-eyebrow">Zawelo</span>
              <h1>Reservations</h1>
              <p>Review requests, confirm stays and follow cancellations.</p>
            </div>
            <div className="ad-head-actions">
              <a href="/en" className="ad-link">View site</a>
              <button type="button" id="ad-logout" className="ad-btn ad-btn-quiet">Log out</button>
            </div>
          </header>
          <section className="ad-card">
            <div className="ad-toolbar">
              <label>
                Status
                <select id="ad-filter">
                  <option value="">All</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <span id="ad-count" className="ad-count" aria-live="polite" />
            </div>
            <div id="ad-list" className="ad-list" aria-busy="true">Loading…</div>
          </section>
        </>
      ) : (
        <section className="ad-login">
          <span className="ad-eyebrow">Zawelo</span>
          <h1>Reservations login</h1>
          <p>This area is for the Zawelo reservations team.</p>
          <form id="ad-login-form">
            <label>
              Password
              <input type="password" name="password" autoComplete="current-password" required />
            </label>
            <button type="submit" className="ad-btn">Log in</button>
            <p id="ad-error" className="ad-error" role="alert" />
          </form>
          <a href="/en" className="ad-link">Back to the site</a>
        </section>
      )}
      <Script src="/admin.js" strategy="afterInteractive" />
    </main>
  );
}
