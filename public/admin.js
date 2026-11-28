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
          body: JSON.stringify({ password: form.password.value }),
        });
        if (!response.ok) throw new Error("bad password");
        window.location.reload();
      } catch {
        error.textContent = "Incorrect password. Please try again.";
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
  const stats = {
    total: document.getElementById("ad-stat-total"),
    pending: document.getElementById("ad-stat-pending"),
    confirmed: document.getElementById("ad-stat-confirmed"),
    closed: document.getElementById("ad-stat-closed"),
  };

  let allBookings = [];
  let visible = [];

  const fmtDate = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const dateText = (booking) => {
    if (booking.kind === "trip") return booking.tripDate || "—";
    return `${booking.checkIn || "—"} → ${booking.checkOut || "—"} · ${booking.nights} nights`;
  };

  const itemLabel = (slug) => String(slug || "").replace(/^rooms\//, "Room: ").replace(/^trips\//, "Trip: ");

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

    const head = el("div", "ad-booking-head");
    const main = el("div", "ad-booking-main");
    const refLine = el("div", "ad-ref-line");
    refLine.appendChild(el("span", "ad-ref", booking.reference));
    refLine.appendChild(el("span", "ad-badge " + booking.status, booking.status));
    main.appendChild(refLine);
    main.appendChild(el("p", "ad-guest", booking.guestName || "Guest"));
    main.appendChild(el("p", "ad-sub", `${itemLabel(booking.slug)} · ${dateText(booking)}`));
    head.appendChild(main);

    const right = el("div", "ad-booking-right");
    right.appendChild(el("div", "ad-price", `${booking.total} ${booking.currency}`));
    right.appendChild(el("div", "ad-date", fmtDate(booking.createdAt)));
    head.appendChild(right);
    wrap.appendChild(head);

    const body = el("div", "ad-booking-body");
    body.hidden = true;

    const details = el("div", "ad-details");
    details.appendChild(detail("Guest", booking.guestName));
    const emailLink = el("a", "", booking.guestEmail);
    emailLink.href = `mailto:${booking.guestEmail}`;
    details.appendChild(detail("Email", emailLink));
    const phoneText = `+${booking.countryCode || ""} ${booking.guestPhone || ""}`.trim();
    const phoneLink = el("a", "", phoneText);
    phoneLink.href = `https://wa.me/${String(booking.countryCode || "")}${String(booking.guestPhone || "").replace(/\D/g, "")}`;
    phoneLink.target = "_blank";
    phoneLink.rel = "noreferrer";
    details.appendChild(detail("Phone / WhatsApp", phoneLink));
    details.appendChild(detail("Guests", `${booking.adults} adults · ${booking.children} children`));
    details.appendChild(detail("Item", itemLabel(booking.slug)));
    details.appendChild(detail("Dates", dateText(booking)));
    details.appendChild(detail("Total", `${booking.total} ${booking.currency}`));
    details.appendChild(detail("Locale", booking.locale || "—"));
    body.appendChild(details);

    if (booking.trips?.length) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", "Added trips: "));
      box.appendChild(document.createTextNode(
        booking.trips.map((t) => `${String(t.slug).replace("trips/", "")} (${t.date || "-"}, ${t.persons}×)`).join(", ")
      ));
      body.appendChild(box);
    }
    if (booking.requests) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", "Guest request: "));
      box.appendChild(document.createTextNode(booking.requests));
      body.appendChild(box);
    }

    const actions = el("div", "ad-actions");
    const select = el("select");
    select.setAttribute("aria-label", `Status for ${booking.reference}`);
    ["pending", "confirmed", "cancelled", "rejected"].forEach((status) => {
      const option = el("option", "", status[0].toUpperCase() + status.slice(1));
      option.value = status;
      if (status === booking.status) option.selected = true;
      select.appendChild(option);
    });
    const note = el("input");
    note.type = "text";
    note.maxLength = 1000;
    note.placeholder = "Internal note (optional)";
    note.value = booking.adminNote || "";
    note.setAttribute("aria-label", `Note for ${booking.reference}`);
    const save = el("button", "ad-btn", "Save changes");
    save.type = "button";
    const saved = el("span", "ad-saved");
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
        if (newBody) newBody.hidden = false;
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

    head.addEventListener("click", () => { body.hidden = !body.hidden; });
    wrap.append(head, body);
    return wrap;
  };

  function applyFilters() {
    const q = String(search?.value || "").trim().toLowerCase();
    const status = String(filter?.value || "");
    visible = allBookings.filter((b) => {
      if (status && b.status !== status) return false;
      if (!q) return true;
      const hay = [b.reference, b.guestName, b.guestEmail, b.guestPhone, b.slug, b.status, b.checkIn, b.checkOut, b.tripDate, b.requests, b.adminNote]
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
      list.appendChild(el("div", "ad-empty", allBookings.length ? "No bookings match your filters." : "No bookings yet."));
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
      list.appendChild(el("div", "ad-empty", "Could not load bookings. Please refresh."));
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
