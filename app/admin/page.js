import Script from "next/script";

import { getAdminSession } from "../../lib/server/auth.js";
import "./admin.css";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const actor = await getAdminSession();
  const authed = !!actor;
  return (
    <main id="admin-root" data-authed={authed ? "1" : "0"} data-actor={actor ? encodeURIComponent(JSON.stringify({ email: actor.email, fullName: actor.fullName, role: actor.role, source: actor.source })) : ""}>
      {authed ? (
        <div className="ad-shell">
          <aside className="ad-sidebar">
            <div className="ad-brand">
              <span className="ad-eyebrow">Zawelo</span>
              <strong data-i18n="brandReservations">Reservations</strong>
              <p data-i18n="brandHint">Manage booking requests, confirmations, and guest communication.</p>
            </div>
            <nav className="ad-nav" aria-label="Dashboard">
              <button type="button" className="ad-nav-item is-active" data-ad-tab="bookings" data-i18n="navBookings">Bookings</button>
              <button type="button" className="ad-nav-item" data-ad-tab="catalog" data-i18n="navCatalog">Catalog</button>
              <button type="button" className="ad-nav-item" data-ad-tab="reports" data-i18n="navReports">Reports</button>
              <button type="button" className="ad-nav-item" data-ad-tab="team" data-i18n="navTeam">Team &amp; Roles</button>
              <button type="button" className="ad-nav-item" data-ad-tab="audit" data-i18n="navAudit">Audit Log</button>
              <button type="button" className="ad-nav-item" data-ad-tab="profile" data-i18n="navProfile">My Profile</button>
              <button type="button" className="ad-nav-item" id="ad-lang-toggle" data-i18n="langToggle">العربية</button>
              <a className="ad-nav-item" href="/en" target="_blank" rel="noreferrer" data-i18n="navViewSite">View site</a>
            </nav>
            <div className="ad-sidebar-foot">
              <div className="ad-actor" id="ad-actor"></div>
              <p className="ad-sidebar-hint" data-i18n="sidebarHint">Tip: click a booking to view details and update its status.</p>
              <button type="button" id="ad-logout" className="ad-btn ad-btn-quiet ad-btn-full" data-i18n="logout">Log out</button>
            </div>
          </aside>

          <section className="ad-main">
            <div className="ad-view" data-ad-view="bookings">
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow" data-i18n="dashboard">Dashboard</span>
                  <h1 data-i18n="bookingsTitle">Bookings</h1>
                  <p data-i18n="bookingsSubtitle">Review new requests, confirm stays, and keep booking details clear for the team.</p>
                </div>
                <div className="ad-head-actions">
                  <button type="button" id="ad-refresh" className="ad-btn ad-btn-quiet" data-i18n="refresh">Refresh</button>
                </div>
              </header>

              <div className="ad-stats" aria-label="Booking stats">
                <div className="ad-stat"><span className="ad-stat-label" data-i18n="statTotal">Total</span><strong id="ad-stat-total">0</strong><small data-i18n="statAllBookings">All bookings</small></div>
                <div className="ad-stat is-pending"><span className="ad-stat-label" data-i18n="statusPending">Pending</span><strong id="ad-stat-pending">0</strong><small data-i18n="statNeedReview">Need review</small></div>
                <div className="ad-stat is-confirmed"><span className="ad-stat-label" data-i18n="statusConfirmed">Confirmed</span><strong id="ad-stat-confirmed">0</strong><small data-i18n="statReadyToHost">Ready to host</small></div>
                <div className="ad-stat is-cancelled"><span className="ad-stat-label" data-i18n="statClosed">Closed</span><strong id="ad-stat-closed">0</strong><small data-i18n="statCancelledRejected">Cancelled / rejected</small></div>
              </div>

              <section className="ad-card">
                <div className="ad-toolbar">
                  <div className="ad-toolbar-left">
                    <label className="ad-field">
                      <span data-i18n="status">Status</span>
                      <select id="ad-filter">
                        <option value="" data-i18n="allBookings">All bookings</option>
                        <option value="pending" data-i18n="statusPending">Pending</option>
                        <option value="confirmed" data-i18n="statusConfirmed">Confirmed</option>
                        <option value="cancelled" data-i18n="statusCancelled">Cancelled</option>
                        <option value="rejected" data-i18n="statusRejected">Rejected</option>
                      </select>
                    </label>
                    <label className="ad-field ad-field-grow">
                      <span data-i18n="search">Search</span>
                      <input id="ad-search" type="search" placeholder="Search by reference, guest, email, phone, room..." data-i18n-placeholder="searchPlaceholder" autoComplete="off" />
                    </label>
                  </div>
                  <span id="ad-count" className="ad-count" aria-live="polite" />
                </div>
                <div id="ad-list" className="ad-list" aria-busy="true">
                  <div className="ad-loading" data-i18n="loadingBookings">Loading bookings…</div>
                </div>
              </section>
            </div>

            <div className="ad-view" data-ad-view="catalog" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow" data-i18n="navCatalog">Catalog</span>
                  <h1 data-i18n="catalogTitle">Rooms &amp; Trips Pricing</h1>
                  <p data-i18n="catalogSubtitle">Manage DB-backed prices and active status. Booking validation uses these values.</p>
                </div>
                <div className="ad-head-actions">
                  <a href="/api/admin/catalog/export" className="ad-btn ad-btn-quiet" target="_blank" rel="noopener" data-i18n="exportJson">Export JSON</a>
                  <button type="button" id="ad-catalog-import" className="ad-btn ad-btn-quiet" data-i18n="importJson">Import JSON</button>
                  <input type="file" id="ad-catalog-import-file" accept="application/json" hidden />
                  <button type="button" id="ad-catalog-refresh" className="ad-btn ad-btn-quiet" data-i18n="refresh">Refresh</button>
                </div>
              </header>
              <section className="ad-card ad-pad"><h2 className="ad-h2" data-i18n="rooms">Rooms</h2><div id="ad-catalog-rooms" className="ad-table-wrap"></div></section>
              <section className="ad-card ad-pad"><h2 className="ad-h2" data-i18n="trips">Trips</h2><div id="ad-catalog-trips" className="ad-table-wrap"></div></section>
            </div>

            <div className="ad-view" data-ad-view="reports" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow" data-i18n="reportsEyebrow">Operations</span>
                  <h1 data-i18n="reportsTitle">Reports</h1>
                  <p data-i18n="reportsSubtitle">Revenue, payment status, upcoming arrivals, and booking sources.</p>
                </div>
                <div className="ad-head-actions">
                  <button type="button" id="ad-reports-refresh" className="ad-btn ad-btn-quiet" data-i18n="refresh">Refresh</button>
                </div>
              </header>
              <div className="ad-stats" aria-label="Report summary">
                <div className="ad-stat"><span className="ad-stat-label" data-i18n="reportBookings">Bookings</span><strong id="ad-report-bookings">0</strong><small data-i18n="reportAllTime">All time</small></div>
                <div className="ad-stat is-confirmed"><span className="ad-stat-label" data-i18n="reportRevenue">Revenue</span><strong id="ad-report-revenue">0</strong><small data-i18n="reportTrackedTotal">Tracked total</small></div>
                <div className="ad-stat is-pending"><span className="ad-stat-label" data-i18n="reportPaid">Paid</span><strong id="ad-report-paid">0</strong><small data-i18n="reportCaptured">Captured</small></div>
                <div className="ad-stat is-cancelled"><span className="ad-stat-label" data-i18n="reportOutstanding">Outstanding</span><strong id="ad-report-outstanding">0</strong><small data-i18n="reportBalance">Balance</small></div>
              </div>
              <section className="ad-card ad-pad"><h2 className="ad-h2" data-i18n="reportUpcoming">Upcoming 30 days</h2><div id="ad-report-upcoming" className="ad-table-wrap"></div></section>
              <section className="ad-card ad-pad"><h2 className="ad-h2" data-i18n="reportRooms">Top rooms</h2><div id="ad-report-rooms" className="ad-table-wrap"></div></section>
              <section className="ad-card ad-pad"><h2 className="ad-h2" data-i18n="reportPayments">Payments</h2><div id="ad-report-payments" className="ad-table-wrap"></div></section>
            </div>

            <div className="ad-view" data-ad-view="team" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow" data-i18n="navTeam">Team</span>
                  <h1 data-i18n="teamTitle">Team &amp; Roles</h1>
                  <p data-i18n="teamSubtitle">Create invites, manage roles, and connect Telegram access.</p>
                </div>
                <div className="ad-head-actions">
                  <button type="button" id="ad-team-refresh" className="ad-btn ad-btn-quiet" data-i18n="refresh">Refresh</button>
                </div>
              </header>
              <section className="ad-card ad-pad">
                <form id="ad-invite-form" className="ad-grid-form">
                  <label className="ad-field"><span data-i18n="name">Name</span><input name="fullName" placeholder="Team member name" /></label>
                  <label className="ad-field"><span data-i18n="email">Email</span><input name="email" type="email" placeholder="name@example.com" /></label>
                  <label className="ad-field"><span data-i18n="phone">Phone</span><input name="phone" placeholder="+20..." /></label>
                  <label className="ad-field"><span data-i18n="role">Role</span><select name="role"><option value="viewer" data-i18n="viewer">Viewer</option><option value="operator" data-i18n="operator">Operator</option><option value="admin" data-i18n="adminRole">Admin</option><option value="owner" data-i18n="owner">Owner</option></select></label>
                  <div className="ad-form-actions"><button type="submit" className="ad-btn" data-i18n="createInvite">Create invite</button><span id="ad-invite-msg" className="ad-muted"></span></div>
                </form>
                <div id="ad-invite-result" className="ad-invite-result" hidden></div>
              </section>
              <section className="ad-card ad-pad"><h2 className="ad-h2" data-i18n="teamMembers">Team members</h2><div id="ad-team-list" className="ad-table-wrap"></div></section>
              <section className="ad-card ad-pad"><h2 className="ad-h2" data-i18n="invites">Invites</h2><div id="ad-invite-list" className="ad-table-wrap"></div></section>
            </div>

            <div className="ad-view" data-ad-view="audit" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow" data-i18n="security">Security</span>
                  <h1 data-i18n="auditTitle">Audit Log</h1>
                  <p data-i18n="auditSubtitle">Track admin logins and important operations.</p>
                </div>
                <div className="ad-head-actions">
                  <button type="button" id="ad-audit-refresh" className="ad-btn ad-btn-quiet" data-i18n="refresh">Refresh</button>
                </div>
              </header>
              <section className="ad-card ad-pad"><div id="ad-audit-list" className="ad-table-wrap"><div className="ad-loading" data-i18n="loadingAudit">Loading audit log…</div></div></section>
            </div>

            <div className="ad-view" data-ad-view="profile" hidden>
              <header className="ad-head">
                <div>
                  <span className="ad-eyebrow" data-i18n="account">Account</span>
                  <h1 data-i18n="profileTitle">My Profile</h1>
                  <p data-i18n="profileSubtitle">Update your admin profile details and avatar.</p>
                </div>
              </header>
              <section className="ad-card ad-pad">
                <form id="ad-profile-form" className="ad-profile-form">
                  <div className="ad-avatar-row">
                    <img id="ad-avatar-preview" className="ad-avatar" alt="Admin avatar" />
                    <div>
                      <label className="ad-field"><span data-i18n="avatarImage">Avatar image</span><input id="ad-avatar-file" type="file" accept="image/*" /></label>
                      <p className="ad-muted" data-i18n="avatarHint">Upload a square image for best results.</p>
                    </div>
                  </div>
                  <label className="ad-field"><span data-i18n="fullName">Full name</span><input name="fullName" /></label>
                  <label className="ad-field"><span data-i18n="email">Email</span><input name="email" disabled /></label>
                  <label className="ad-field"><span data-i18n="phone">Phone</span><input name="phone" /></label>
                  <label className="ad-field"><span data-i18n="role">Role</span><input name="role" disabled /></label>
                  <div className="ad-form-actions"><button type="submit" className="ad-btn" data-i18n="saveProfile">Save profile</button><span id="ad-profile-msg" className="ad-muted"></span></div>
                </form>
              </section>
            </div>
          </section>
        </div>
      ) : (
        <div className="ad-login-wrap">
          <section className="ad-login">
            <span className="ad-eyebrow">Zawelo</span>
            <h1 data-i18n="loginTitle">Admin Login</h1>
            <p data-i18n="loginSubtitle">Sign in to manage reservations, confirm bookings, and handle cancellations.</p>
            <form id="ad-login-form" className="ad-login-form">
              <label className="ad-field">
                <span data-i18n="email">Email</span>
                <input type="email" name="email" autoComplete="username" placeholder="admin@zawelo.com" />
              </label>
              <label className="ad-field">
                <span data-i18n="password">Password</span>
                <input type="password" name="password" autoComplete="current-password" placeholder="Enter your password" required />
              </label>
              <button type="submit" className="ad-btn ad-btn-full" data-i18n="signIn">Sign in</button>
              <p id="ad-error" className="ad-error" role="alert" />
            </form>
            <p className="ad-login-note" data-i18n="loginNote">Use your Supabase admin account email and password.</p>
            <a href="/en" className="ad-link" data-i18n="backToWebsite">← Back to website</a>
          </section>
        </div>
      )}
      <Script src="/booking-data.js" strategy="afterInteractive" />
      <Script src="/admin.js" strategy="afterInteractive" />
    </main>
  );
}
