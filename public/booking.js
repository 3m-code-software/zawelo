/* Zawelo live booking flow. Keeps the reference markup pixel-identical and
   adds the 5-step wizard, booking lookup and room/trip call-to-action wiring. */
(() => {
  const root = document.documentElement;
  const lang = root.lang || "ar";
  const catalogue = window.ZAWELO_BOOKING_DATA || { labels: {}, rooms: {}, trips: {} };
  const L = catalogue.labels[lang] || catalogue.labels.en || catalogue.labels.ar || {};
  const contact = window.ZAWELO_CONTACT || {};
  const params = new URLSearchParams(window.location.search);
  const page = document.querySelector(".zw-page")?.dataset.page || "";
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;",
  })[c]);
  const money = (value) => "$" + Number(value || 0).toLocaleString("en-US");
  const int = (value, fallback, min, max) => {
    const number = Number.parseInt(value, 10);
    return Number.isNaN(number) ? fallback : Math.min(max, Math.max(min, number));
  };
  const fullRoom = (value) => value ? (value.startsWith("rooms/") ? value : "rooms/" + value) : "";
  const fullTrip = (value) => value ? (value.startsWith("trips/") ? value : "trips/" + value) : "";
  const statusLabel = (status) => L[status] || status;
  const PAY_LABELS = {
    en: {
      payment: "Payment", unpaid: "Unpaid", deposit_pending: "Receipt submitted", deposit_paid: "Deposit paid",
      paid: "Paid", refunded: "Refunded", failed: "Failed", deposit: "Deposit", paidAmount: "Paid amount",
      method: "Payment method", paymentReference: "Payment reference", receipt: "Receipt file", submitReceipt: "Submit receipt",
      viewReceipt: "View receipt", qrTicket: "Booking QR", noReceipts: "No receipts uploaded yet.", bankTransfer: "Bank transfer",
      cash: "Cash", card: "Card", other: "Other", uploaded: "Receipt submitted for review.", uploadFailed: "Could not submit the receipt.",
      referenceLabel: "Reference", showQr: "Show QR", hideQr: "Hide QR",
    },
    ar: {
      payment: "الدفع", unpaid: "غير مدفوع", deposit_pending: "تم إرسال الإيصال", deposit_paid: "العربون مدفوع",
      paid: "مدفوع", refunded: "مسترد", failed: "فاشل", deposit: "العربون", paidAmount: "المبلغ المدفوع",
      method: "طريقة الدفع", paymentReference: "مرجع الدفع", receipt: "ملف الإيصال", submitReceipt: "إرسال الإيصال",
      viewReceipt: "عرض الإيصال", qrTicket: "رمز حجز QR", noReceipts: "لم يتم رفع إيصالات بعد.", bankTransfer: "تحويل بنكي",
      cash: "نقدًا", card: "بطاقة", other: "أخرى", uploaded: "تم إرسال الإيصال للمراجعة.", uploadFailed: "تعذّر إرسال الإيصال.",
      referenceLabel: "المرجع", showQr: "عرض QR", hideQr: "إخفاء QR",
    },
  };
  const payLabel = (key) => (PAY_LABELS[lang === "ar" ? "ar" : "en"] || PAY_LABELS.en)[key] || PAY_LABELS.en[key] || key;
  const addDays = (value, days) => {
    const date = new Date(value + "T00:00:00Z");
    if (Number.isNaN(date.getTime())) return "";
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };

  function attachSteppers(scope) {
    scope.querySelectorAll(".stepper:not([data-zwb-bound])").forEach((stepper) => {
      stepper.setAttribute("data-zwb-bound", "1");
      const output = stepper.querySelector("output");
      const buttons = [...stepper.querySelectorAll("button")];
      if (!output || buttons.length < 2) return;
      buttons.forEach((button, index) => {
        button.addEventListener("click", () => {
          const min = Number(output.dataset.min || (index === 0 ? 0 : 1));
          const max = Number(output.dataset.max || 12);
          const delta = index === 0 ? -1 : 1;
          output.textContent = String(Math.min(max, Math.max(min, (parseInt(output.textContent, 10) || min) + delta)));
          output.dispatchEvent(new Event("zwb:step", { bubbles: true }));
        });
      });
    });
  }

  /* Room pages: the reference already links to /booking with the current
     dates. Keep that link in sync with whatever the visitor picks. */
  function initRoomPage() {
    const card = document.querySelector(".book-card");
    const link = card?.querySelector('a.btn[href*="/booking?"]');
    if (!link) return;
    const dates = [...card.querySelectorAll('input[type="date"]')];
    const sync = () => {
      const url = new URL(link.href, window.location.origin);
      if (dates[0]) url.searchParams.set("checkIn", dates[0].value);
      if (dates[1]) url.searchParams.set("checkOut", dates[1].value);
      const outputs = [...card.querySelectorAll(".stepper output")];
      if (outputs[1]) url.searchParams.set("adults", outputs[1].textContent.trim());
      if (outputs[2]) url.searchParams.set("children", outputs[2].textContent.trim());
      link.href = url.pathname + url.search;
    };
    dates.forEach((input) => input.addEventListener("change", sync));
    card.addEventListener("zwb:step", sync);
    sync();
  }

  /* Trip pages: turn "Continue" into a booking request pre-filled with the
     picked date and party size. */
  function initTripPage() {
    const card = document.querySelector(".book-card .bc-form");
    const button = document.querySelector(".book-card .btn");
    const slug = page.replace("trips/", "");
    if (card && button && slug) {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        const date = button.dataset.date || "";
        if (!date) return;
        const persons = int(card.querySelector(".stepper output")?.textContent, 2, 1, 12);
        window.location.href = `/${lang}/booking?trip=${encodeURIComponent(slug)}&date=${date}&persons=${persons}`;
      });
    }
    document.querySelectorAll(`a.link[href="/${lang}/booking"]`).forEach((link) => {
      const url = new URL(link.href, window.location.origin);
      url.searchParams.set("trip", slug);
      link.href = url.pathname + url.search;
    });
  }

  function initWizard() {
    const bf = document.querySelector(".bf");
    const main = document.querySelector(".bf-main");
    const aside = document.querySelector(".bf-sum-body");
    if (!bf || !main || !aside) return;

    const state = {
      step: 1,
      maxStep: 1,
      checkIn: params.get("checkIn") || "",
      checkOut: params.get("checkOut") || "",
      adults: int(params.get("adults"), 2, 1, 12),
      children: int(params.get("children"), 0, 0, 8),
      room: fullRoom(params.get("room")),
      trips: params.get("trip") ? [{
        slug: fullTrip(params.get("trip")),
        date: params.get("date") || "",
        persons: int(params.get("persons"), 2, 1, 12),
      }] : [],
      guests: { name: "", email: "", phone: "", countryCode: "20", requests: "" },
    };
    const originalStep1 = main.innerHTML;
    if (params.get("trip")) state.trips = state.trips.filter((trip) => catalogue.trips[lang]?.some((item) => item.slug === trip.slug));

    const rooms = catalogue.rooms[lang] || [];
    const trips = catalogue.trips[lang] || [];
    const roomsBySlug = Object.fromEntries(rooms.map((item) => [item.slug, item]));
    const tripsBySlug = Object.fromEntries(trips.map((item) => [item.slug, item]));

    const nights = () => {
      if (!state.checkIn || !state.checkOut) return 0;
      const value = Math.round((new Date(state.checkOut + "T00:00:00Z") - new Date(state.checkIn + "T00:00:00Z")) / 86400000);
      return Math.min(30, Math.max(0, value));
    };
    const tripLineTotal = (trip) => (tripsBySlug[trip.slug]?.price || 0) * int(trip.persons, 1, 1, 12);
    const tripTotal = () => state.trips.reduce((sum, trip) => sum + tripLineTotal(trip), 0);
    const roomTotal = () => (state.room ? (roomsBySlug[state.room]?.price || 0) * nights() : 0);
    const total = () => roomTotal() + tripTotal();

    function syncSummary() {
      let box = aside.querySelector(".zwb-sum");
      if (!box) {
        box = document.createElement("div");
        box.className = "zwb-sum";
        aside.prepend(box);
      }
      const lines = [];
      if (state.room) {
        const r = roomsBySlug[state.room];
        lines.push(`<div><span>${esc(L.roomSelected)}</span><b>${esc(r?.name || state.room)}</b></div>`);
        if (nights() > 0) lines.push(`<div class="zwb-sum-sub"><span>${nights()} ${esc(L.nights)} × ${money(r?.price || 0)}</span><b>${esc(money(roomTotal()))}</b></div>`);
      } else {
        lines.push(`<div><span>${esc(L.room)}</span><b>${esc(L.noRoom)}</b></div>`);
      }
      lines.push(`<div><span>${esc(L.dates)}</span><b>${esc(state.checkIn || "—")} → ${esc(state.checkOut || state.trips[0]?.date || "—")}</b></div>`);
      if (state.trips.length) {
        lines.push(`<div class="zwb-sum-head"><span>${esc(L.trips)}</span><b>${state.trips.length}</b></div>`);
        state.trips.forEach((trip) => {
          const t = tripsBySlug[trip.slug];
          if (!t) return;
          lines.push(`<div class="zwb-sum-sub"><span>${esc(t.name)} × ${int(trip.persons, 1, 1, 12)}</span><b>${esc(money(tripLineTotal(trip)))}</b></div>`);
        });
      }
      lines.push(`<div class="zwb-sum-total"><span>${esc(L.total)}</span><b>${esc(money(total()))}</b></div>`);
      lines.push(`<p>${esc(L.noPrepay)}</p>`);
      box.innerHTML = lines.join("");
    }

    function updateSteps() {
      [...bf.querySelectorAll(".bf-steps li")].forEach((item, index) => {
        const number = index + 1;
        item.classList.toggle("is-on", number === state.step);
        item.classList.toggle("is-done", number < state.step);
        const button = item.querySelector("button");
        if (button) button.disabled = number > state.maxStep;
      });
    }

    function readStep1() {
      const dates = [...main.querySelectorAll('input[type="date"]')];
      if (dates[0]) state.checkIn = dates[0].value;
      if (dates[1]) state.checkOut = dates[1].value;
      const outputs = [...main.querySelectorAll(".stepper output")];
      if (outputs[1]) state.adults = int(outputs[1].textContent, state.adults, 1, 12);
      if (outputs[2]) state.children = int(outputs[2].textContent, state.children, 0, 8);
      syncSummary();
    }

    function renderStep1() {
      main.innerHTML = originalStep1;
      const dates = [...main.querySelectorAll('input[type="date"]')];
      if (dates[0]) dates[0].value = state.checkIn;
      if (dates[1]) dates[1].value = state.checkOut;
      const outputs = [...main.querySelectorAll(".stepper output")];
      if (outputs[0]) {
        outputs[0].dataset.min = "1";
        outputs[0].dataset.max = "30";
        outputs[0].textContent = String(Math.max(1, nights()));
      }
      if (outputs[1]) {
        outputs[1].dataset.min = "1";
        outputs[1].textContent = String(state.adults);
      }
      if (outputs[2]) {
        outputs[2].dataset.min = "0";
        outputs[2].textContent = String(state.children);
      }
      const hint = main.querySelector(".fld-hint");
      if (hint) hint.textContent = hint.textContent.replace(/^\d+/, String(Math.max(1, nights())));
      const recalc = () => {
        if (dates[0]?.value && dates[1]?.value) {
          const value = Math.round((new Date(dates[1].value + "T00:00:00Z") - new Date(dates[0].value + "T00:00:00Z")) / 86400000);
          const count = Math.min(30, Math.max(1, value));
          if (outputs[0]) outputs[0].textContent = String(count);
          if (hint) hint.textContent = hint.textContent.replace(/^\d+/, String(count));
        }
        readStep1();
      };
      dates.forEach((input) => input.addEventListener("change", recalc));
      attachSteppers(main);
      outputs[0]?.addEventListener("zwb:step", () => {
        const count = Math.max(1, int(outputs[0].textContent, 1, 1, 30));
        outputs[0].textContent = String(count);
        if (dates[0]?.value && dates[1]) dates[1].value = addDays(dates[0].value, count);
        if (hint) hint.textContent = hint.textContent.replace(/^\d+/, String(count));
        readStep1();
      });
      let error = main.querySelector("#zwb-step1-error");
      if (!error) {
        error = document.createElement("p");
        error.className = "zwb-error";
        error.id = "zwb-step1-error";
        error.setAttribute("role", "alert");
        main.querySelector(".bf-actions")?.after(error);
      }
      main.querySelector(".bf-actions .btn")?.addEventListener("click", () => {
        readStep1();
        if (!state.checkIn || !state.checkOut || nights() < 1) {
          error.textContent = L.invalidDates || L.invalid || L.error;
          return;
        }
        error.textContent = "";
        state.maxStep = Math.max(state.maxStep, 2);
        go(2);
      });
      syncSummary();
    }

    function renderStep2() {
      const skip = `
        <button type="button" class="zwb-choice${state.room ? "" : " is-on"}" data-room="">
          <span class="zwb-choice-body"><b>${esc(L.noRoom || "No room — trip only")}</b><small>${esc(L.tripOnly || "Trip only")}</small></span>
          <span class="zwb-check" aria-hidden="true"></span>
        </button>`;
      const options = skip + rooms.map((room) => `
        <button type="button" class="zwb-choice${room.slug === state.room ? " is-on" : ""}" data-room="${esc(room.slug)}">
          <img src="/uploads/rooms/${esc(room.slug.split("/")[1])}/01.jpg" alt="${esc(room.name)}" loading="lazy" decoding="async" onerror="this.style.display='none'"/>
          <span class="zwb-choice-body"><b>${esc(room.name)}</b><small>${money(room.price)} ${esc(L.perNight)}</small></span>
          <span class="zwb-check" aria-hidden="true"></span>
        </button>`).join("");
      main.innerHTML = `
        <section class="bf-panel">
          <h2 class="h3">${esc(L.chooseRoom)}</h2>
          <div class="zwb-grid">${options}</div>
          <div class="bf-actions zwb-actions">
            <button type="button" class="btn btn-quiet" data-back>${esc(L.back)}</button>
            <button type="button" class="btn btn-terra" data-next>${esc(L.continue)}</button>
          </div>
        </section>`;
      main.querySelectorAll("[data-room]").forEach((button) => {
        button.addEventListener("click", () => {
          state.room = button.dataset.room;
          main.querySelectorAll("[data-room]").forEach((item) => item.classList.toggle("is-on", item === button));
          syncSummary();
        });
      });
      wireNav(2, () => true);
    }

    function renderStep3() {
      const selected = Object.fromEntries(state.trips.map((trip) => [trip.slug, trip]));
      const options = trips.map((trip) => {
        const picked = selected[trip.slug];
        const persons = picked?.persons || state.adults;
        return `
          <label class="zwb-trip${picked ? " is-on" : ""}">
            <input type="checkbox" data-trip="${esc(trip.slug)}"${picked ? " checked" : ""}/>
            <span class="zwb-trip-name"><b>${esc(trip.name)}</b><small>${money(trip.price)} ${esc(L.perPerson)}</small></span>
            <span class="zwb-trip-fields"${picked ? "" : " hidden"}>
              <input type="date" aria-label="${esc(L.tripDate)}" data-trip-date="${esc(trip.slug)}" value="${esc(picked?.date || state.checkIn || "")}"/>
              <input type="number" min="1" max="12" aria-label="${esc(L.persons)}" data-trip-persons="${esc(trip.slug)}" value="${persons}"/>
              <span class="zwb-trip-line" data-trip-line="${esc(trip.slug)}">${esc(money(trip.price * persons))}</span>
            </span>
          </label>`;
      }).join("");
      main.innerHTML = `
        <section class="bf-panel">
          <h2 class="h3">${esc(L.trips)}</h2>
          <p class="zwb-note">${esc(L.skipTrips || "")}</p>
          <div class="zwb-list">${options}</div>
          <div class="bf-actions zwb-actions">
            <button type="button" class="btn btn-quiet" data-back>${esc(L.back)}</button>
            <button type="button" class="btn btn-terra" data-next>${esc(L.continue)}</button>
          </div>
          <p class="zwb-error" id="zwb-step-error" role="alert"></p>
        </section>`;

      const readTrips = () => {
        state.trips = [...main.querySelectorAll("[data-trip]:checked")].map((checkbox) => {
          const slug = checkbox.dataset.trip;
          const persons = int(main.querySelector(`[data-trip-persons="${slug}"]`)?.value, state.adults, 1, 12);
          const line = main.querySelector(`[data-trip-line="${slug}"]`);
          if (line) line.textContent = money((tripsBySlug[slug]?.price || 0) * persons);
          return {
            slug,
            date: main.querySelector(`[data-trip-date="${slug}"]`)?.value || state.checkIn,
            persons,
          };
        });
        syncSummary();
      };

      main.querySelectorAll("[data-trip]").forEach((checkbox) => {
        checkbox.addEventListener("change", () => {
          const label = checkbox.closest(".zwb-trip");
          label.classList.toggle("is-on", checkbox.checked);
          label.querySelector(".zwb-trip-fields").hidden = !checkbox.checked;
          readTrips();
        });
      });
      main.querySelectorAll("[data-trip-persons], [data-trip-date]").forEach((input) => {
        input.addEventListener("input", readTrips);
        input.addEventListener("change", readTrips);
      });

      wireNav(3, () => {
        readTrips();
        const error = main.querySelector("#zwb-step-error");
        if (!state.room && !state.trips.length) {
          if (error) error.textContent = L.invalid || L.error;
          return false;
        }
        if (error) error.textContent = "";
        return true;
      });
      readTrips();
    }

    function countryOptions() {
      const countries = window.ZAWELO_DYNAMIC?.countries || [];
      if (!countries.length || !window.Intl?.DisplayNames) {
        return '<option value="20">🇪🇬 Egypt +20</option>';
      }
      const display = new Intl.DisplayNames([lang], { type: "region" });
      const flag = (code) => String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)));
      return countries
        .map((item) => ({ ...item, name: display.of(item.c) || item.c }))
        .sort((a, b) => a.name.localeCompare(b.name, lang))
        .map((item) => `<option value="${esc(item.d)}"${item.d === "20" ? " selected" : ""}>${flag(item.c)} ${esc(item.name)} +${esc(item.d)}</option>`)
        .join("");
    }

    function renderStep4() {
      const g = state.guests;
      main.innerHTML = `
        <section class="bf-panel">
          <h2 class="h3">${esc(L.details)}</h2>
          <form class="zwb-form" novalidate>
            <label class="fld"><span>${esc(L.fullName)}</span><input name="name" required maxlength="120" autocomplete="name" value="${esc(g.name)}"/></label>
            <div class="form-row">
              <label class="fld"><span>${esc(L.email)}</span><input name="email" type="email" required maxlength="150" autocomplete="email" value="${esc(g.email)}"/></label>
              <label class="fld"><span>${esc(L.phone)}</span><span class="zwb-phone">
                <select name="countryCode" aria-label="${esc(L.phone)}">${countryOptions()}</select>
                <input name="phone" type="tel" required maxlength="24" autocomplete="tel-national" value="${esc(g.phone)}"/>
              </span></label>
            </div>
            <label class="fld"><span>${esc(L.requests)}</span><textarea name="requests" rows="4" maxlength="1000" placeholder="${esc(L.requestsPh)}">${esc(g.requests)}</textarea></label>
          </form>
          <div class="bf-actions zwb-actions">
            <button type="button" class="btn btn-quiet" data-back>${esc(L.back)}</button>
            <button type="button" class="btn btn-terra" data-next>${esc(L.continue)}</button>
          </div>
        </section>`;
      const readGuests = () => {
        const form = main.querySelector(".zwb-form");
        const field = (name) => form.elements.namedItem(name);
        state.guests = {
          name: field("name").value.trim(),
          email: field("email").value.trim(),
          phone: field("phone").value.trim(),
          countryCode: field("countryCode").value,
          requests: field("requests").value.trim(),
        };
      };
      main.querySelector(".zwb-form")?.addEventListener("input", readGuests);
      wireNav(4, () => {
        readGuests();
        if (state.guests.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.guests.email) || state.guests.phone.replace(/\D/g, "").length < 6) {
          main.querySelector(".zwb-form")?.classList.add("is-invalid");
          main.querySelector(".zwb-form input[name='name']")?.focus();
          return false;
        }
        main.querySelector(".zwb-form")?.classList.remove("is-invalid");
        return true;
      });
    }

    function renderStep5() {
      const g = state.guests;
      const tripLabels = state.trips.map((trip) => `${tripsBySlug[trip.slug]?.name || trip.slug} × ${trip.persons}`).join(", ");
      main.innerHTML = `
        <section class="bf-panel">
          <h2 class="h3">${esc(L.review)}</h2>
          <div class="zwb-review">
            <div><span>${esc(L.room)}</span><b>${esc(state.room ? roomsBySlug[state.room]?.name : L.noRoom)}</b></div>
            <div><span>${esc(L.dates)}</span><b>${esc(state.checkIn || "—")} → ${esc(state.checkOut || "—")}${state.room ? ` · ${nights()} ${esc(L.nights)}` : ""}</b></div>
            <div><span>${esc(L.adults)}</span><b>${state.adults}${state.children ? ` · ${state.children} ${esc(L.children)}` : ""}</b></div>
            ${tripLabels ? `<div><span>${esc(L.trips)}</span><b>${esc(tripLabels)}</b></div>` : ""}
            <div><span>${esc(L.fullName)}</span><b>${esc(g.name)}</b></div>
            <div><span>${esc(L.email)}</span><b>${esc(g.email)}</b></div>
            <div><span>${esc(L.phone)}</span><b>+${esc(g.countryCode)} ${esc(g.phone)}</b></div>
            ${g.requests ? `<div><span>${esc(L.requests)}</span><b>${esc(g.requests)}</b></div>` : ""}
            <div class="zwb-sum-total"><span>${esc(L.total)}</span><b>${esc(money(total()))}</b></div>
          </div>
          <p class="zwb-note">${esc(L.noPrepay)}</p>
          <div class="bf-actions zwb-actions">
            <button type="button" class="btn btn-quiet" data-back>${esc(L.back)}</button>
            <button type="button" class="btn btn-terra" id="zwb-send">${esc(L.send)}</button>
          </div>
          <p class="zwb-error" id="zwb-error" role="alert"></p>
        </section>`;
      wireNav(5, () => true);
      main.querySelector("#zwb-send")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;
        const error = main.querySelector("#zwb-error");
        error.textContent = "";
        button.disabled = true;
        button.textContent = L.loading;
        try {
          const response = await fetch("/api/bookings", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              kind: state.room ? "room" : "trip",
              slug: state.room || state.trips[0]?.slug || "",
              locale: lang,
              checkIn: state.room ? state.checkIn : null,
              checkOut: state.room ? state.checkOut : null,
              adults: state.adults,
              children: state.children,
              guestName: state.guests.name,
              guestEmail: state.guests.email,
              guestPhone: state.guests.phone,
              countryCode: state.guests.countryCode,
              requests: state.guests.requests,
              trips: state.trips.filter((trip) => tripsBySlug[trip.slug]),
            }),
          });
          const result = await response.json();
          if (!response.ok) {
            const messages = {
              invalid_dates: L.invalidDates || L.invalid,
              invalid_guest: L.invalid,
              dates_unavailable: `${L.reserved} — ${L.error}`,
            };
            error.textContent = messages[result.error] || L.error;
            button.disabled = false;
            button.textContent = L.send;
            return;
          }
          renderSuccess(result.reference);
        } catch {
          error.textContent = L.error;
          button.disabled = false;
          button.textContent = L.send;
        }
      });
    }

    function renderSuccess(reference) {
      const waNumber = String(contact.whatsapp || "201066094050").replace(/\D/g, "");
      const message = `${L.successTitle} — ${reference}\n${window.location.origin}/${lang}/my-booking`;
      main.innerHTML = `
        <section class="bf-panel zwb-success" role="status">
          <span class="zwb-tick" aria-hidden="true">✓</span>
          <h2 class="h3">${esc(L.successTitle)}</h2>
          <p>${esc(L.successBody)}</p>
          <div class="zwb-review"><div><span>${esc(L.reference)}</span><b dir="ltr">${esc(reference)}</b></div>
            <div><span>${esc(L.status)}</span><b>${esc(statusLabel("pending"))}</b></div>
            <div class="zwb-sum-total"><span>${esc(L.total)}</span><b>${esc(money(total()))}</b></div></div>
          <div class="bf-actions zwb-actions">
            <a class="btn btn-terra" href="https://wa.me/${esc(waNumber)}?text=${encodeURIComponent(message)}" target="_blank" rel="noopener">${esc(L.whatsapp)}</a>
            <a class="btn btn-quiet" href="/${esc(lang)}/my-booking">${esc(L.manage)}</a>
          </div>
        </section>`;
      syncSummary();
      main.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function wireNav(step, beforeNext) {
      main.querySelector("[data-back]")?.addEventListener("click", () => go(step - 1));
      main.querySelector("[data-next]")?.addEventListener("click", () => {
        if (!beforeNext()) return;
        state.maxStep = Math.max(state.maxStep, step + 1);
        go(step + 1);
      });
    }

    function go(step) {
      if (step < 1 || step > 5 || step > state.maxStep) return;
      state.step = step;
      updateSteps();
      if (step === 1) renderStep1();
      if (step === 2) renderStep2();
      if (step === 3) renderStep3();
      if (step === 4) renderStep4();
      if (step === 5) renderStep5();
      bf.querySelector(".bf-anchor")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    [...bf.querySelectorAll(".bf-steps button")].forEach((button, index) => {
      button.addEventListener("click", () => go(index + 1));
    });

    if (state.room || state.trips.length) {
      state.maxStep = state.room ? 2 : 3;
      state.step = state.maxStep;
    }
    updateSteps();
    renderStep1();
    if (state.step !== 1) go(state.step);
  }

  function initManage() {
    const form = document.querySelector(".mb-form");
    if (!form) return;
    const inputs = form.querySelectorAll(".form-row input");
    let box = form.parentElement.querySelector(".zwb-manage");
    if (!box) {
      box = document.createElement("div");
      box.className = "zwb-manage";
      form.after(box);
    }
    let accountBox = form.parentElement.querySelector(".zwb-account-bookings");
    if (!accountBox) {
      accountBox = document.createElement("div");
      accountBox.className = "zwb-account-bookings";
      form.before(accountBox);
    }

    const rooms = catalogue.rooms[lang] || [];
    const trips = catalogue.trips[lang] || [];
    const roomsBySlug = Object.fromEntries(rooms.map((item) => [item.slug, item]));
    const tripsBySlug = Object.fromEntries(trips.map((item) => [item.slug, item]));
    const fmtDate = (value) => {
      if (!value) return "—";
      const date = new Date(value + "T00:00:00Z");
      if (Number.isNaN(date.getTime())) return value;
      try {
        return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
      } catch {
        return value;
      }
    };
    const roomName = (booking) => {
      if (booking.kind === "trip") {
        const trip = tripsBySlug[booking.slug] || tripsBySlug[fullTrip(booking.slug)];
        return trip?.name || booking.slug.replace(/^trips\//, "");
      }
      return roomsBySlug[booking.slug]?.name || booking.slug.replace(/^rooms\//, "");
    };
    const dateText = (booking) => booking.kind === "trip"
      ? fmtDate(booking.tripDate)
      : `${fmtDate(booking.checkIn)} → ${fmtDate(booking.checkOut)}`;
    const guestsText = (booking) => {
      const parts = [`${booking.adults} ${L.adults || "adults"}`];
      if (Number(booking.children) > 0) parts.push(`${booking.children} ${L.children || "children"}`);
      return parts.join(" · ");
    };

    const loadReceipts = async (reference, email, host) => {
      host.textContent = L.loading || payLabel("noReceipts");
      try {
        const response = await fetch(`/api/bookings/${encodeURIComponent(reference)}/payment?email=${encodeURIComponent(email)}`, { cache: "no-store" });
        const payload = await response.json().catch(() => ({}));
        host.textContent = "";
        if (!response.ok) { host.textContent = payLabel("uploadFailed"); return; }
        const payments = Array.isArray(payload.payments) ? payload.payments : [];
        if (!payments.length) { host.textContent = payLabel("noReceipts"); return; }
        payments.forEach((payment) => {
          const line = document.createElement("div");
          line.className = "zwb-receipt-row";
          const info = document.createElement("span");
          info.textContent = `${money(payment.amount)} · ${payLabel(payment.status) || payment.status}${payment.method ? ` · ${payment.method}` : ""}`;
          line.appendChild(info);
          if (payment.receiptUrl) {
            const link = document.createElement("a");
            link.className = "btn btn-quiet";
            link.href = payment.receiptUrl;
            link.target = "_blank";
            link.rel = "noopener";
            link.textContent = payLabel("viewReceipt");
            line.appendChild(link);
          }
          host.appendChild(line);
        });
      } catch {
        host.textContent = payLabel("uploadFailed");
      }
    };

    const paymentSection = (booking, email) => {
      const wrap = document.createElement("div");
      wrap.className = "zwb-payment";
      const head = document.createElement("div");
      head.className = "zwb-payment-head";
      const title = document.createElement("strong");
      title.textContent = payLabel("payment");
      const state = document.createElement("span");
      state.className = `zwb-status zwb-status-${booking.paymentStatus || "unpaid"}`;
      state.textContent = payLabel(booking.paymentStatus || "unpaid") || booking.paymentStatus;
      head.append(title, state);
      wrap.appendChild(head);

      const facts = document.createElement("div");
      facts.className = "zwb-payment-facts";
      [[payLabel("deposit"), money(booking.depositAmount)], [payLabel("paidAmount"), money(booking.paidAmount)]].forEach(([label, value]) => {
        const row = document.createElement("div");
        const span = document.createElement("span");
        span.textContent = label;
        const b = document.createElement("b");
        b.textContent = value;
        row.append(span, b);
        facts.appendChild(row);
      });
      wrap.appendChild(facts);

      const qrButton = document.createElement("button");
      qrButton.type = "button";
      qrButton.className = "btn btn-quiet";
      qrButton.textContent = payLabel("showQr");
      const qr = document.createElement("img");
      qr.className = "zwb-qr-img";
      qr.alt = payLabel("qrTicket");
      qr.hidden = true;
      qr.addEventListener("error", () => { qr.hidden = true; qrButton.textContent = payLabel("uploadFailed"); });
      qrButton.addEventListener("click", () => {
        if (qr.hidden) {
          qr.src = `/api/bookings/${encodeURIComponent(booking.reference)}/qr?email=${encodeURIComponent(email)}`;
          qr.hidden = false;
          qrButton.textContent = payLabel("hideQr");
        } else {
          qr.hidden = true;
          qrButton.textContent = payLabel("showQr");
        }
      });
      wrap.append(qrButton, qr);

      const receipts = document.createElement("div");
      receipts.className = "zwb-receipt-list";
      wrap.appendChild(receipts);
      loadReceipts(booking.reference, email, receipts);

      if (!["cancelled", "rejected"].includes(booking.status)) {
        const form = document.createElement("form");
        form.className = "zwb-receipt-form";
        const method = document.createElement("select");
        method.required = true;
        [["bank transfer", payLabel("bankTransfer")], ["cash", payLabel("cash")], ["card", payLabel("card")], ["other", payLabel("other")]].forEach(([value, label]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          method.appendChild(option);
        });
        const amount = document.createElement("input");
        amount.type = "number";
        amount.min = "1";
        amount.step = "0.01";
        amount.required = true;
        amount.value = String(Number(booking.depositAmount) > 0 ? booking.depositAmount : booking.total || 0);
        amount.setAttribute("aria-label", payLabel("deposit"));
        const paymentRef = document.createElement("input");
        paymentRef.type = "text";
        paymentRef.maxLength = 120;
        paymentRef.placeholder = payLabel("paymentReference");
        const file = document.createElement("input");
        file.type = "file";
        file.required = true;
        file.accept = "image/jpeg,image/png,image/webp,application/pdf";
        file.setAttribute("aria-label", payLabel("receipt"));
        const submit = document.createElement("button");
        submit.type = "submit";
        submit.className = "btn btn-terra";
        submit.textContent = payLabel("submitReceipt");
        const note = document.createElement("span");
        note.className = "zwb-payment-note";
        form.append(method, amount, paymentRef, file, submit, note);
        form.addEventListener("submit", async (event) => {
          event.preventDefault();
          submit.disabled = true;
          note.textContent = "";
          try {
            const data = new FormData();
            data.set("reference", booking.reference);
            data.set("email", email);
            data.set("method", method.value);
            data.set("amount", amount.value);
            data.set("paymentReference", paymentRef.value);
            data.set("receipt", file.files?.[0]);
            const response = await fetch(`/api/bookings/${encodeURIComponent(booking.reference)}/payment`, { method: "POST", body: data });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || payLabel("uploadFailed"));
            if (result.booking) {
              booking.paymentStatus = result.booking.paymentStatus;
              booking.depositAmount = result.booking.depositAmount;
              state.textContent = payLabel(booking.paymentStatus) || booking.paymentStatus;
              facts.children[0].lastElementChild.textContent = money(booking.depositAmount);
            }
            note.textContent = payLabel("uploaded");
            note.className = "zwb-payment-note is-ok";
            file.value = "";
            await loadReceipts(booking.reference, email, receipts);
          } catch (error) {
            note.textContent = error.message === "uploadFailed" ? payLabel("uploadFailed") : error.message;
            note.className = "zwb-payment-note is-error";
          } finally {
            submit.disabled = false;
          }
        });
        wrap.appendChild(form);
      }
      return wrap;
    };

    const card = (booking, lookupEmail) => {
      const bookingEmail = lookupEmail || booking.guestEmail || booking.guest_email || "";
      const waNumber = String(contact.whatsapp || "201066094050").replace(/\D/g, "");
      const message = `${L.reference}: ${booking.reference}`;
      const wrap = document.createElement("div");
      wrap.className = "zwb-manage-card";

      const head = document.createElement("div");
      head.className = "zwb-manage-head";
      const ref = document.createElement("div");
      ref.className = "zwb-manage-ref";
      const refLabel = document.createElement("span");
      refLabel.textContent = L.reference;
      const refValue = document.createElement("b");
      refValue.dir = "ltr";
      refValue.textContent = booking.reference;
      ref.append(refLabel, refValue);
      const status = document.createElement("span");
      status.className = `zwb-status zwb-status-${booking.status || "pending"}`;
      status.textContent = statusLabel(booking.status);
      head.append(ref, status);
      wrap.appendChild(head);

      const lines = [
        [booking.kind === "trip" ? (L.trips || L.room) : L.room, roomName(booking)],
        [L.dates, dateText(booking)],
        [L.adults, guestsText(booking)],
        [L.total, money(booking.total)],
        [payLabel("payment"), payLabel(booking.paymentStatus || "unpaid") || booking.paymentStatus],
      ];
      lines.forEach(([label, value]) => {
        const row = document.createElement("div");
        row.className = "zwb-manage-row";
        const span = document.createElement("span");
        span.textContent = label;
        const strong = document.createElement("b");
        strong.textContent = value;
        row.append(span, strong);
        wrap.appendChild(row);
      });

      if (booking.trips?.length) {
        const section = document.createElement("div");
        section.className = "zwb-manage-trips";
        const title = document.createElement("div");
        title.className = "zwb-manage-trips-title";
        title.textContent = L.trips;
        section.appendChild(title);
        booking.trips.forEach((trip) => {
          const item = document.createElement("div");
          item.className = "zwb-manage-trip";
          const info = document.createElement("div");
          info.className = "zwb-manage-trip-info";
          const name = document.createElement("b");
          const tripItem = tripsBySlug[trip.slug] || tripsBySlug[fullTrip(trip.slug)];
          name.textContent = tripItem?.name || trip.slug.replace(/^trips\//, "");
          const meta = document.createElement("small");
          const metaParts = [];
          if (trip.date) metaParts.push(fmtDate(trip.date));
          const persons = int(trip.persons, 1, 1, 12);
          metaParts.push(`${persons} ${L.persons || ""}`.trim());
          meta.textContent = metaParts.join(" · ");
          info.append(name, meta);
          const price = document.createElement("b");
          price.className = "zwb-manage-trip-price";
          price.textContent = money((Number(trip.price) || 0) * persons);
          item.append(info, price);
          section.appendChild(item);
        });
        wrap.appendChild(section);
      }

      if (booking.adminNote) {
        const note = document.createElement("p");
        note.className = "zwb-note";
        note.textContent = booking.adminNote;
        wrap.appendChild(note);
      }

      wrap.appendChild(paymentSection(booking, bookingEmail));

      const actions = document.createElement("div");
      actions.className = "bf-actions zwb-actions";
      const wa = document.createElement("a");
      wa.className = "btn btn-terra";
      wa.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
      wa.target = "_blank";
      wa.rel = "noopener";
      wa.textContent = L.whatsapp;
      actions.appendChild(wa);
      const arrival = booking.kind === "trip" ? booking.tripDate : booking.checkIn;
      const cutoff = arrival ? Date.parse(arrival + "T00:00:00Z") - 24 * 60 * 60 * 1000 : null;
      const canCancel = !["cancelled", "rejected"].includes(booking.status)
        && (cutoff === null || (Number.isFinite(cutoff) && Date.now() < cutoff));
      if (canCancel) {
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "btn btn-quiet";
        cancel.textContent = L.cancelRequest;
        cancel.addEventListener("click", async () => {
          if (!window.confirm(L.cancelConfirm)) return;
          cancel.disabled = true;
          try {
            const response = await fetch("/api/bookings/cancel", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ reference: booking.reference, email: bookingEmail || inputs[1]?.value }),
            });
            const result = await response.json();
            if (response.ok) {
              box.innerHTML = "";
              box.appendChild(card(result.booking, bookingEmail || inputs[1]?.value));
            } else {
              cancel.disabled = false;
              box.textContent = result.error === "contact_hotel" ? L.whatsapp : (statusLabel(result.error) || L.error);
            }
          } catch {
            cancel.disabled = false;
            box.textContent = L.error;
          }
        });
        actions.appendChild(cancel);
      }
      wrap.appendChild(actions);
      return wrap;
    };

    let currentCustomer = null;
    const loadAccountBookings = async () => {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const me = await meRes.json().catch(() => ({}));
        currentCustomer = me?.customer || null;
        if (currentCustomer?.email && inputs[1] && !inputs[1].value) inputs[1].value = currentCustomer.email;
        if (!currentCustomer) return;
        const br = await fetch("/api/auth/bookings", { cache: "no-store" });
        const bd = await br.json().catch(() => ({}));
        const bookings = Array.isArray(bd.bookings) ? bd.bookings : [];
        accountBox.innerHTML = "";
        if (!bookings.length) return;
        const title = document.createElement("h3");
        title.className = "h4";
        title.textContent = (L.myBookings || "My bookings");
        accountBox.appendChild(title);
        bookings.forEach((b) => accountBox.appendChild(card(b, b.guestEmail || currentCustomer.email || "")));
      } catch {}
    };
    loadAccountBookings();

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      box.textContent = L.loading;
      const lookupEmail = inputs[1]?.value || "";
      try {
        const response = await fetch("/api/bookings/lookup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ reference: inputs[0]?.value, email: lookupEmail }),
        });
        const result = await response.json();
        box.textContent = "";
        if (!response.ok) {
          box.textContent = result.error === "not_found" ? L.notFound : L.error;
          return;
        }
        if (currentCustomer) {
          try { await fetch("/api/auth/bookings/claim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reference: result.booking.reference, email: lookupEmail }) }); } catch {}
        }
        box.appendChild(card(result.booking, lookupEmail));
        if (currentCustomer) loadAccountBookings();
      } catch {
        box.textContent = L.error;
      }
    });
  }

  /* site.js owns the room-page nights stepper; binding it here too would
     double-count. The wizard and trip card get their own scoped bindings. */
  if (page === "booking") initWizard();
  else if (page.startsWith("rooms/")) initRoomPage();
  else if (page.startsWith("trips/")) {
    const form = document.querySelector(".book-card .bc-form");
    if (form) {
      const output = form.querySelector(".stepper output");
      if (output) output.dataset.min = "1";
      attachSteppers(form);
    }
    initTripPage();
  } else if (page === "my-booking") initManage();
})();
