/* Zawelo reservations dashboard. Plain DOM code; user data is never injected as HTML. */
(() => {
  const root = document.getElementById("admin-root");
  if (!root) return;
  const authed = root.dataset.authed === "1";

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };

  if (!authed) {
    const form = document.getElementById("ad-login-form");
    const error = document.getElementById("ad-error");
    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      error.textContent = "";
      const button = form.querySelector("button");
      const original = button.textContent;
      button.disabled = true;
      button.textContent = "Signing in...";
      try {
        const response = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: form.email?.value || "", password: form.password.value }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "bad password");
        window.location.reload();
      } catch (e) {
        error.textContent = e.message === "forbidden" ? "This account is not authorized for admin access." : "Incorrect email or password.";
        button.disabled = false;
        button.textContent = original;
      }
    });
    return;
  }

  const list = document.getElementById("ad-list");
  const count = document.getElementById("ad-count");
  const filter = document.getElementById("ad-filter");
  const search = document.getElementById("ad-search");
  const logout = document.getElementById("ad-logout");
  const refresh = document.getElementById("ad-refresh");
  const actorBox = document.getElementById("ad-actor");
  try {
    const actor = root.dataset.actor ? JSON.parse(decodeURIComponent(root.dataset.actor)) : null;
    if (actor && actorBox) {
      actorBox.textContent = "";
      actorBox.appendChild(el("strong", "", actor.fullName || actor.email || "Admin"));
      actorBox.appendChild(el("span", "", `${actor.email || ""}${actor.role ? " · " + actor.role : ""}`));
    }
  } catch {}
  const stats = {
    total: document.getElementById("ad-stat-total"),
    pending: document.getElementById("ad-stat-pending"),
    confirmed: document.getElementById("ad-stat-confirmed"),
    closed: document.getElementById("ad-stat-closed"),
  };

  let allBookings = [];
  let visible = [];

  const catalogue = window.ZAWELO_BOOKING_DATA || { rooms: {}, trips: {} };
  const roomsBySlug = {};
  const tripsBySlug = {};
  Object.values(catalogue.rooms || {}).forEach((items) => (items || []).forEach((item) => { if (item?.slug) roomsBySlug[item.slug] = item; }));
  Object.values(catalogue.trips || {}).forEach((items) => (items || []).forEach((item) => { if (item?.slug) tripsBySlug[item.slug] = item; }));

  const fmtDateTime = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };
  const fmtDay = (value) => {
    if (!value) return "—";
    const d = new Date(String(value).length <= 10 ? `${value}T00:00:00Z` : value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  };
  const money = (amount, currency) => {
    const n = Number(amount);
    if (!Number.isFinite(n)) return `${amount ?? "—"} ${currency || "USD"}`.trim();
    try { return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", maximumFractionDigits: 0 }).format(n); }
    catch { return `${n} ${currency || "USD"}`; }
  };
  const statusMeta = {
    pending: { label: "Pending review", className: "pending" },
    confirmed: { label: "Confirmed", className: "confirmed" },
    cancelled: { label: "Cancelled", className: "cancelled" },
    rejected: { label: "Rejected", className: "rejected" },
  };

  const roomName = (booking) => {
    if (booking.kind === "trip") {
      const key = String(booking.slug || "");
      const trip = tripsBySlug[key] || tripsBySlug[key.replace(/^trips\//, "")] || tripsBySlug[`trips/${key}`];
      return trip?.name || key.replace(/^trips\//, "") || "Trip";
    }
    const key = String(booking.slug || "");
    const room = roomsBySlug[key] || roomsBySlug[key.replace(/^rooms\//, "")] || roomsBySlug[`rooms/${key}`];
    return room?.name || key.replace(/^rooms\//, "") || "Room";
  };

  const stayText = (booking) => {
    if (booking.kind === "trip") return fmtDay(booking.tripDate);
    const nights = Number(booking.nights) || 0;
    return `${fmtDay(booking.checkIn)} → ${fmtDay(booking.checkOut)}${nights ? ` · ${nights} night${nights === 1 ? "" : "s"}` : ""}`;
  };

  const guestsText = (booking) => {
    const adults = Number(booking.adults) || 0;
    const children = Number(booking.children) || 0;
    return `${adults} adult${adults === 1 ? "" : "s"}${children ? ` · ${children} child${children === 1 ? "" : "ren"}` : ""}`;
  };

  const detail = (label, valueNode) => {
    const wrap = el("div", "ad-detail");
    wrap.appendChild(el("span", "ad-detail-label", label));
    const v = el("div", "ad-detail-value");
    if (valueNode instanceof Node) v.appendChild(valueNode);
    else v.textContent = valueNode == null || valueNode === "" ? "—" : String(valueNode);
    wrap.appendChild(v);
    return wrap;
  };

  const setStats = (bookings) => {
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const closed = bookings.filter((b) => b.status === "cancelled" || b.status === "rejected").length;
    stats.total.textContent = String(bookings.length);
    stats.pending.textContent = String(pending);
    stats.confirmed.textContent = String(confirmed);
    stats.closed.textContent = String(closed);
  };

  const row = (booking) => {
    const wrap = el("article", "ad-booking");
    wrap.dataset.ref = booking.reference;
    const meta = statusMeta[booking.status] || { label: booking.status || "Unknown", className: "pending" };

    const head = el("button", "ad-booking-head");
    head.type = "button";
    head.setAttribute("aria-expanded", "false");

    const main = el("div", "ad-booking-main");
    const refLine = el("div", "ad-ref-line");
    refLine.appendChild(el("span", "ad-ref", booking.reference));
    refLine.appendChild(el("span", `ad-badge ${meta.className}`, meta.label));
    if (booking.kind === "trip") refLine.appendChild(el("span", "ad-kind", "Trip only"));
    main.appendChild(refLine);
    main.appendChild(el("p", "ad-guest", booking.guestName || "Guest"));
    main.appendChild(el("p", "ad-sub", `${roomName(booking)} · ${stayText(booking)}`));
    head.appendChild(main);

    const right = el("div", "ad-booking-right");
    right.appendChild(el("div", "ad-price", money(booking.total, booking.currency)));
    right.appendChild(el("div", "ad-date", `Created ${fmtDateTime(booking.createdAt)}`));
    head.appendChild(right);
    wrap.appendChild(head);

    const body = el("div", "ad-booking-body");
    body.hidden = true;

    const details = el("div", "ad-details");
    details.appendChild(detail("Guest name", booking.guestName || "—"));
    const email = booking.guestEmail || "";
    if (email) {
      const emailLink = el("a", "", email);
      emailLink.href = `mailto:${email}`;
      details.appendChild(detail("Email", emailLink));
    } else {
      details.appendChild(detail("Email", "—"));
    }
    const phoneDigits = `${String(booking.countryCode || "").replace(/\D/g, "")}${String(booking.guestPhone || "").replace(/\D/g, "")}`;
    const phoneText = `+${String(booking.countryCode || "").replace(/\D/g, "")} ${booking.guestPhone || ""}`.trim();
    if (phoneDigits) {
      const phoneLink = el("a", "", phoneText);
      phoneLink.href = `https://wa.me/${phoneDigits}`;
      phoneLink.target = "_blank";
      phoneLink.rel = "noreferrer";
      details.appendChild(detail("Phone / WhatsApp", phoneLink));
    } else {
      details.appendChild(detail("Phone / WhatsApp", "—"));
    }
    details.appendChild(detail("Guests", guestsText(booking)));
    details.appendChild(detail(booking.kind === "trip" ? "Trip" : "Room", roomName(booking)));
    details.appendChild(detail("Stay dates", stayText(booking)));
    details.appendChild(detail("Total", money(booking.total, booking.currency)));
    details.appendChild(detail("Locale", String(booking.locale || "—").toUpperCase()));
    body.appendChild(details);

    if (booking.trips?.length) {
      const tripsBox = el("div", "ad-trips");
      tripsBox.appendChild(el("div", "ad-trips-title", "Added trips"));
      booking.trips.forEach((trip) => {
        const t = el("div", "ad-trip");
        const mainTrip = el("div", "ad-trip-main");
        const key = String(trip.slug || "");
        const tripItem = tripsBySlug[key] || tripsBySlug[key.replace(/^trips\//, "")] || tripsBySlug[`trips/${key}`];
        mainTrip.appendChild(el("b", "", tripItem?.name || key.replace(/^trips\//, "") || "Trip"));
        const metaParts = [];
        if (trip.date) metaParts.push(fmtDay(trip.date));
        const persons = Number(trip.persons) || 1;
        metaParts.push(`${persons} person${persons === 1 ? "" : "s"}`);
        mainTrip.appendChild(el("span", "", metaParts.join(" · ")));
        t.appendChild(mainTrip);
        const lineTotal = (Number(trip.price) || 0) * persons;
        t.appendChild(el("span", "ad-trip-price", money(lineTotal, booking.currency)));
        tripsBox.appendChild(t);
      });
      body.appendChild(tripsBox);
    }

    if (booking.requests) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", "Guest request: "));
      box.appendChild(document.createTextNode(booking.requests));
      body.appendChild(box);
    }
    if (booking.adminNote) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", "Internal note: "));
      box.appendChild(document.createTextNode(booking.adminNote));
      body.appendChild(box);
    }

    const actions = el("div", "ad-actions");
    const select = el("select");
    select.setAttribute("aria-label", `Status for ${booking.reference}`);
    ["pending", "confirmed", "cancelled", "rejected"].forEach((status) => {
      const option = el("option", "", (statusMeta[status]?.label || status));
      option.value = status;
      if (status === booking.status) option.selected = true;
      select.appendChild(option);
    });
    const note = el("input");
    note.type = "text";
    note.maxLength = 1000;
    note.placeholder = "Add internal note (optional)";
    note.value = booking.adminNote || "";
    note.setAttribute("aria-label", `Note for ${booking.reference}`);
    const save = el("button", "ad-btn", "Save changes");
    save.type = "button";
    const saved = el("span", "ad-saved", "", );
    save.addEventListener("click", async (e) => {
      e.stopPropagation();
      saved.textContent = "";
      saved.className = "ad-saved";
      save.disabled = true;
      try {
        const response = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.reference)}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: select.value, note: note.value }),
        });
        if (!response.ok) throw new Error("save failed");
        const payload = await response.json().catch(() => ({}));
        const updated = payload.booking || { ...booking, status: select.value, adminNote: note.value };
        allBookings = allBookings.map((b) => (b.reference === booking.reference ? { ...b, ...updated } : b));
        saved.textContent = "Saved";
        render();
        const newRow = list.querySelector(`[data-ref="${booking.reference}"]`);
        const newBody = newRow?.querySelector(".ad-booking-body");
        const newHead = newRow?.querySelector(".ad-booking-head");
        if (newBody) newBody.hidden = false;
        if (newHead) newHead.setAttribute("aria-expanded", "true");
      } catch {
        saved.textContent = "Save failed";
        saved.classList.add("is-error");
      } finally {
        save.disabled = false;
      }
    });
    [select, note].forEach((n) => n.addEventListener("click", (e) => e.stopPropagation()));
    actions.append(select, note, save, saved);
    body.appendChild(actions);

    head.addEventListener("click", () => {
      const open = body.hidden;
      body.hidden = !open;
      head.setAttribute("aria-expanded", String(open));
    });
    wrap.append(head, body);
    return wrap;
  };

  function applyFilters() {
    const q = String(search?.value || "").trim().toLowerCase();
    const status = String(filter?.value || "");
    visible = allBookings.filter((b) => {
      if (status && b.status !== status) return false;
      if (!q) return true;
      const item = roomName(b).toLowerCase();
      const tripNames = (b.trips || []).map((t) => {
        const key = String(t.slug || "");
        const tripItem = tripsBySlug[key] || tripsBySlug[key.replace(/^trips\//, "")] || tripsBySlug[`trips/${key}`];
        return tripItem?.name || key;
      }).join(" ").toLowerCase();
      const hay = [b.reference, b.guestName, b.guestEmail, b.guestPhone, b.slug, item, tripNames, b.status, b.checkIn, b.checkOut, b.tripDate, b.requests, b.adminNote]
        .filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
  }

  function render() {
    applyFilters();
    setStats(allBookings);
    list.textContent = "";
    count.textContent = `${visible.length} booking${visible.length === 1 ? "" : "s"}${allBookings.length !== visible.length ? ` of ${allBookings.length}` : ""}`;
    if (!visible.length) {
      const empty = el("div", "ad-empty");
      empty.appendChild(el("strong", "", allBookings.length ? "No bookings match your filters" : "No bookings yet"));
      empty.appendChild(el("p", "", allBookings.length ? "Try changing the status filter or search term." : "New booking requests will appear here."));
      list.appendChild(empty);
      return;
    }
    visible.forEach((booking) => list.appendChild(row(booking)));
  }

  async function load() {
    list.setAttribute("aria-busy", "true");
    list.textContent = "";
    list.appendChild(el("div", "ad-loading", "Loading bookings…"));
    refresh && (refresh.disabled = true);
    try {
      const response = await fetch("/api/admin/bookings", { cache: "no-store" });
      if (response.status === 401) { window.location.reload(); return; }
      if (!response.ok) throw new Error("load failed");
      const { bookings } = await response.json();
      allBookings = Array.isArray(bookings) ? bookings : [];
      render();
    } catch {
      list.textContent = "";
      const err = el("div", "ad-empty");
      err.appendChild(el("strong", "", "Could not load bookings"));
      err.appendChild(el("p", "", "Check your connection and try refreshing."));
      list.appendChild(err);
    } finally {
      list.removeAttribute("aria-busy");
      refresh && (refresh.disabled = false);
    }
  }

  filter?.addEventListener("change", render);
  search?.addEventListener("input", render);
  refresh?.addEventListener("click", load);
  logout?.addEventListener("click", async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  });
  load();
})();
