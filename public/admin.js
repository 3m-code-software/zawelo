/* Zawelo reservations dashboard. Plain DOM code; user data is never injected as HTML. */
(() => {
  const root = document.getElementById("admin-root");
  if (!root) return;
  const authed = root.dataset.authed === "1";

  const I18N = {
    en: {
      brandReservations: "Reservations", brandHint: "Manage booking requests, confirmations, and guest communication.",
      logout: "Log out", dashboard: "Dashboard", navBookings: "Bookings", navCatalog: "Catalog", navReports: "Reports",
      navTeam: "Team & Roles", navAudit: "Audit Log", navProfile: "My Profile", navViewSite: "View site",
      sidebarHint: "Tip: click a booking to view details and update its status.", bookingsTitle: "Bookings",
      bookingsSubtitle: "Review new requests, confirm stays, and keep booking details clear for the team.", refresh: "Refresh",
      statTotal: "Total", statAllBookings: "All bookings", statusPending: "Pending", statNeedReview: "Need review",
      statusConfirmed: "Confirmed", statReadyToHost: "Ready to host", statClosed: "Closed", statCancelledRejected: "Cancelled / rejected",
      status: "Status", allBookings: "All bookings", statusCancelled: "Cancelled", statusRejected: "Rejected", search: "Search",
      searchPlaceholder: "Search by reference, guest, email, phone, room...", loadingBookings: "Loading bookings…",
      catalogTitle: "Rooms & Trips Pricing", catalogSubtitle: "Manage DB-backed prices and active status. Booking validation uses these values.",
      exportJson: "Export JSON", importJson: "Import JSON", rooms: "Rooms", trips: "Trips",
      reportsEyebrow: "Operations", reportsTitle: "Reports", reportsSubtitle: "Revenue, payment status, upcoming arrivals, and booking sources.",
      reportBookings: "Bookings", reportAllTime: "All time", reportRevenue: "Revenue", reportTrackedTotal: "Tracked total",
      reportPaid: "Paid", reportCaptured: "Captured", reportOutstanding: "Outstanding", reportBalance: "Balance",
      reportUpcoming: "Upcoming 30 days", reportRooms: "Top rooms", reportPayments: "Payments",
      teamTitle: "Team & Roles", teamSubtitle: "Create invites, manage roles, and connect Telegram access.",
      name: "Name", email: "Email", phone: "Phone", role: "Role", viewer: "Viewer", operator: "Operator", adminRole: "Admin",
      owner: "Owner", createInvite: "Create invite", teamMembers: "Team members", invites: "Invites", security: "Security",
      auditTitle: "Audit Log", auditSubtitle: "Track admin logins and important operations.", loadingAudit: "Loading audit log…",
      account: "Account", profileTitle: "My Profile", profileSubtitle: "Update your admin profile details and avatar.",
      avatarImage: "Avatar image", avatarHint: "Upload a square image for best results.", fullName: "Full name",
      saveProfile: "Save profile", loginTitle: "Admin Login", loginSubtitle: "Sign in to manage reservations, confirm bookings, and handle cancellations.",
      password: "Password", signIn: "Sign in", signingIn: "Signing in...", loginNote: "Use your Supabase admin account email and password.", badLogin: "Incorrect email or password.",
      backToWebsite: "← Back to website", guestName: "Guest name", phoneWhatsapp: "Phone / WhatsApp", guests: "Guests",
      stayDates: "Stay dates", total: "Total", locale: "Locale", addedTrips: "Added trips", person: "person", persons: "persons",
      night: "night", nights: "nights", guestRequest: "Guest request:", internalNote: "Internal note:", tripOnly: "Trip only",
      trip: "Trip", room: "Room", saveChanges: "Save changes", addNote: "Add internal note (optional)", readOnly: "You have read-only access to bookings.",
      saved: "Saved", saveFailed: "Save failed", noBookings: "No bookings yet", noMatch: "No bookings match your filters",
      noMatchHint: "Try changing the status filter or search term.", newBookingsHint: "New booking requests will appear here.",
      couldNotLoad: "Could not load bookings", loadHint: "Check your connection and try refreshing.", pendingReview: "Pending review",
      created: "Created", reference: "Reference", payment: "Payment", paymentStatus: "Payment status", paymentMethod: "Method", deposit: "Deposit",
      paidAmount: "Paid amount", paymentReference: "Payment reference", receipt: "Receipt", submitReceipt: "Submit receipt",
      viewReceipt: "View receipt", noPayments: "No payment receipts yet.", noNotifications: "No customer notifications yet.",
      notifyCustomer: "Notify customer", channel: "Channel", message: "Message", send: "Send", emailChannel: "Email",
      whatsappChannel: "WhatsApp", telegramChannel: "Telegram", qrChannel: "QR", systemChannel: "System", approve: "Approve deposit",
      reject: "Reject", markPaid: "Mark paid", refund: "Refund", markFailed: "Mark failed", reviewPayment: "Review payment",
      unpaid: "Unpaid", depositPending: "Receipt submitted", depositPaid: "Deposit paid", paid: "Paid", refunded: "Refunded", failed: "Failed",
      slug: "Slug", price: "Price", sort: "Sort", inv: "Inv", blockedDates: "Blocked dates", active: "Active", action: "Action",
      save: "Save", savedShort: "Saved", importFailed: "Import failed", invalidJson: "Invalid JSON", imported: "Imported",
      time: "Time", actor: "Actor", action: "Action", entity: "Entity", metadata: "Metadata", telegramLinked: "linked", notLinked: "not linked", expires: "Expires",
      delete: "Delete", copyLink: "Copy link", inviteCreated: "Invite created.", inviteLink: "Invite link (send to team member):",
      uploadingAvatar: "Uploading avatar...", avatarUpdated: "Avatar updated.", uploadFailed: "Upload failed", saving: "Saving...",
      creating: "Creating...", accepted: "Accepted", expired: "Expired", telegram: "Telegram", loading: "Loading...", failed: "Failed",
      noAccess: "You do not have access to this section.", summary: "Report summary", bookingSuffix: "bookings", bookingSuffixOne: "booking",
      of: "of", reportsEmpty: "No data in this range.", upcomingCount: "Upcoming arrivals", source: "Source", qrTicket: "Booking QR",
    },
    ar: {
      brandReservations: "الحجوزات", brandHint: "إدارة طلبات الحجز والتأكيدات وتواصل الضيوف.",
      logout: "تسجيل الخروج", dashboard: "لوحة التحكم", navBookings: "الحجوزات", navCatalog: "الكتالوج", navReports: "التقارير",
      navTeam: "الفريق والصلاحيات", navAudit: "سجل التدقيق", navProfile: "ملفي", navViewSite: "عرض الموقع",
      sidebarHint: "انقر على أي حجز لعرض التفاصيل وتحديث حالته.", bookingsTitle: "الحجوزات",
      bookingsSubtitle: "راجع الطلبات الجديدة، أكد الإقامات، واجعل تفاصيل الحجز واضحة للفريق.", refresh: "تحديث",
      statTotal: "الإجمالي", statAllBookings: "كل الحجوزات", statusPending: "قيد الانتظار", statNeedReview: "بانتظار المراجعة",
      statusConfirmed: "مؤكد", statReadyToHost: "جاهز للاستقبال", statClosed: "مغلق", statCancelledRejected: "ملغي / مرفوض",
      status: "الحالة", allBookings: "كل الحجوزات", statusCancelled: "ملغي", statusRejected: "مرفوض", search: "بحث",
      searchPlaceholder: "ابحث بالمرجع أو الضيف أو البريد أو الهاتف أو الغرفة...", loadingBookings: "جارٍ تحميل الحجوزات…",
      catalogTitle: "أسعار الغرف والرحلات", catalogSubtitle: "إدارة الأسعار والحالة من قاعدة البيانات؛ validated الحجز يستخدم هذه القيم.",
      exportJson: "تصدير JSON", importJson: "استيراد JSON", rooms: "الغرف", trips: "الرحلات",
      reportsEyebrow: "العمليات", reportsTitle: "التقارير", reportsSubtitle: "الإيرادات، حالة الدفع، الوصول القادم، ومصادر الحجوزات.",
      reportBookings: "الحجوزات", reportAllTime: "كل الوقت", reportRevenue: "الإيرادات", reportTrackedTotal: "الإجمالي المسجل",
      reportPaid: "المدفوع", reportCaptured: "المستلم", reportOutstanding: "المتبقي", reportBalance: "الرصيد",
      reportUpcoming: "خلال 30 يومًا", reportRooms: "أكثر الغرف حجزًا", reportPayments: "المدفوعات",
      teamTitle: "الفريق والصلاحيات", teamSubtitle: "أنشئ دعوات، أدِر الصلاحيات، واربط وصول تليجرام.",
      name: "الاسم", email: "البريد الإلكتروني", phone: "الهاتف", role: "الدور", viewer: "مشاهد", operator: "مشغّل", adminRole: "مدير",
      owner: "مالك", createInvite: "إنشاء دعوة", teamMembers: "أعضاء الفريق", invites: "الدعوات", security: "الأمان",
      auditTitle: "سجل التدقيق", auditSubtitle: "تتبّع تسجيلات دخول المديرين والعمليات المهمة.", loadingAudit: "جارٍ تحميل سجل التدقيق…",
      account: "الحساب", profileTitle: "ملفي", profileSubtitle: "حدّث بياناتك وصورتك الشخصية كمدير.",
      avatarImage: "الصورة الشخصية", avatarHint: "ارفع صورة مربعة للحصول على أفضل نتيجة.", fullName: "الاسم الكامل",
      saveProfile: "حفظ الملف", loginTitle: "دخول الإدارة", loginSubtitle: "سجّل الدخول لإدارة الحجوزات وتأكيدها ومعالجة الإلغاءات.",
      password: "كلمة المرور", signIn: "تسجيل الدخول", signingIn: "جارٍ تسجيل الدخول...", loginNote: "استخدم بريد حساب الإدارة في Supabase وكلمة المرور.", badLogin: "البريد أو كلمة المرور غير صحيحة.",
      backToWebsite: "← العودة إلى الموقع", guestName: "اسم الضيف", phoneWhatsapp: "الهاتف / واتساب", guests: "الضيوف",
      stayDates: "تواريخ الإقامة", total: "الإجمالي", locale: "اللغة", addedTrips: "الرحلات المضافة", person: "شخص", persons: "أشخاص",
      night: "ليلة", nights: "ليالي", guestRequest: "طلب الضيف:", internalNote: "ملاحظة داخلية:", tripOnly: "رحلة فقط",
      trip: "رحلة", room: "غرفة", saveChanges: "حفظ التغييرات", addNote: "أضف ملاحظة داخلية (اختياري)", readOnly: "لديك صلاحية قراءة فقط للحجوزات.",
      saved: "تم الحفظ", saveFailed: "فشل الحفظ", noBookings: "لا توجد حجوزات بعد", noMatch: "لا توجد حجوزات مطابقة للفلاتر",
      noMatchHint: "جرّب تغيير فلتر الحالة أو كلمة البحث.", newBookingsHint: "ستظهر طلبات الحجز الجديدة هنا.",
      couldNotLoad: "تعذّر تحميل الحجوزات", loadHint: "تحقق من الاتصال ثم أعد التحديث.", pendingReview: "بانتظار المراجعة",
      created: "تاريخ الإنشاء", reference: "المرجع", payment: "الدفع", paymentStatus: "حالة الدفع", paymentMethod: "الطريقة", deposit: "العربون",
      paidAmount: "المبلغ المدفوع", paymentReference: "مرجع الدفع", receipt: "الإيصال", submitReceipt: "إرسال الإيصال",
      viewReceipt: "عرض الإيصال", noPayments: "لا توجد إيصالات دفع بعد.", noNotifications: "لا توجد إشعارات للعميل بعد.",
      notifyCustomer: "إشعار العميل", channel: "القناة", message: "الرسالة", send: "إرسال", emailChannel: "البريد",
      whatsappChannel: "واتساب", telegramChannel: "تليجرام", qrChannel: "رمز QR", systemChannel: "النظام", approve: "اعتماد العربون",
      reject: "رفض", markPaid: "تحديد كمدفوع", refund: "استرداد", markFailed: "فشل الدفع", reviewPayment: "مراجعة الدفع",
      unpaid: "غير مدفوع", depositPending: "تم إرسال الإيصال", depositPaid: "العربون مدفوع", paid: "مدفوع", refunded: "مسترد", failed: "فاشل",
      slug: "المعرّف", price: "السعر", sort: "الترتيب", inv: "المتوفر", blockedDates: "التواريخ المحجوبة", active: "مفعّل", action: "إجراء",
      save: "حفظ", savedShort: "تم", importFailed: "فشل الاستيراد", invalidJson: "JSON غير صالح", imported: "تم الاستيراد",
      time: "الوقت", actor: "المستخدم", action: "الإجراء", entity: "العنصر", metadata: "البيانات", telegramLinked: "مرتبط", notLinked: "غير مرتبط", expires: "تنتهي",
      delete: "حذف", copyLink: "نسخ الرابط", inviteCreated: "تم إنشاء الدعوة.", inviteLink: "رابط الدعوة (أرسله للعضو):",
      uploadingAvatar: "جارٍ رفع الصورة...", avatarUpdated: "تم تحديث الصورة.", uploadFailed: "فشل الرفع", saving: "جارٍ الحفظ...",
      creating: "جارٍ الإنشاء...", accepted: "مقبولة", expired: "منتهية", telegram: "تليجرام", loading: "جارٍ التحميل...", failed: "فشل",
      noAccess: "لا لديك صلاحية الوصول لهذا القسم.", summary: "ملخص التقرير", bookingSuffix: "حجوزات", bookingSuffixOne: "حجز",
      of: "من", reportsEmpty: "لا توجد بيانات في هذا النطاق.", upcomingCount: "الوصول القادم", source: "المصدر", qrTicket: "رمز حجز QR",
    },
  };
  let adminLang = "en";
  try { adminLang = localStorage.getItem("zw-admin-lang") === "ar" ? "ar" : "en"; } catch {}
  const t = (key, fallback) => I18N[adminLang]?.[key] ?? I18N.en[key] ?? fallback ?? key;
  const applyI18n = () => {
    document.documentElement.lang = adminLang;
    document.documentElement.dir = adminLang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach((node) => { node.textContent = t(node.dataset.i18n); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => { node.placeholder = t(node.dataset.i18nPlaceholder); });
    const toggle = document.getElementById("ad-lang-toggle");
    if (toggle) toggle.textContent = adminLang === "ar" ? "English" : "العربية";
  };
  applyI18n();
  document.getElementById("ad-lang-toggle")?.addEventListener("click", () => {
    adminLang = adminLang === "ar" ? "en" : "ar";
    try { localStorage.setItem("zw-admin-lang", adminLang); } catch {}
    applyI18n();
    render?.();
    if (currentTab === "catalog") loadCatalog();
    if (currentTab === "reports") loadReports();
    if (currentTab === "team") loadTeam();
    if (currentTab === "audit") loadAudit();
  });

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
      button.textContent = t("signingIn");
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
        error.textContent = e.message === "forbidden" ? t("noAccess") : t("badLogin");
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
  let actor = null;
  let currentTab = "bookings";
  try {
    actor = root.dataset.actor ? JSON.parse(decodeURIComponent(root.dataset.actor)) : null;
    if (actor && actorBox) {
      actorBox.textContent = "";
      actorBox.appendChild(el("strong", "", actor.fullName || actor.email || "Admin"));
      actorBox.appendChild(el("span", "", `${actor.email || ""}${actor.role ? " · " + actor.role : ""}`));
    }
  } catch {}
  const roleRank = { viewer: 1, operator: 2, admin: 3, owner: 4 };
  const can = (required) => (roleRank[actor?.role] || 0) >= (roleRank[required] || 99);
  const tabs = Array.from(document.querySelectorAll("[data-ad-tab]"));
  const views = Array.from(document.querySelectorAll("[data-ad-view]"));
  tabs.forEach((t) => {
    const name = t.dataset.adTab;
    if ((name === "audit" || name === "team" || name === "catalog") && !can("admin")) t.hidden = true;
  });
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
    return d.toLocaleString(adminLang === "ar" ? "ar-EG" : "en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };
  const fmtDay = (value) => {
    if (!value) return "—";
    const d = new Date(String(value).length <= 10 ? `${value}T00:00:00Z` : value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString(adminLang === "ar" ? "ar-EG" : "en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  };
  const money = (amount, currency) => {
    const n = Number(amount);
    if (!Number.isFinite(n)) return `${amount ?? "—"} ${currency || "USD"}`.trim();
    try { return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", maximumFractionDigits: 0 }).format(n); }
    catch { return `${n} ${currency || "USD"}`; }
  };
  const statusMeta = {
    pending: { key: "pendingReview", label: "Pending review", className: "pending" },
    confirmed: { key: "statusConfirmed", label: "Confirmed", className: "confirmed" },
    cancelled: { key: "statusCancelled", label: "Cancelled", className: "cancelled" },
    rejected: { key: "statusRejected", label: "Rejected", className: "rejected" },
  };
  const paymentMeta = {
    unpaid: { key: "unpaid", className: "pending" },
    deposit_pending: { key: "depositPending", className: "pending" },
    deposit_paid: { key: "depositPaid", className: "confirmed" },
    paid: { key: "paid", className: "confirmed" },
    refunded: { key: "refunded", className: "cancelled" },
    failed: { key: "failed", className: "rejected" },
  };
  const paymentLabel = (status) => {
    const meta = paymentMeta[status] || paymentMeta.unpaid;
    return t(meta.key, status || "unpaid");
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
    return `${fmtDay(booking.checkIn)} → ${fmtDay(booking.checkOut)}${nights ? ` · ${nights} ${t(nights === 1 ? "night" : "nights")}` : ""}`;
  };

  const guestsText = (booking) => {
    const adults = Number(booking.adults) || 0;
    const children = Number(booking.children) || 0;
    const adultLabel = adminLang === "ar" ? (adults === 1 ? "بالغ" : "بالغون") : (adults === 1 ? "adult" : "adults");
    const childLabel = adminLang === "ar" ? (children === 1 ? "طفل" : "أطفال") : (children === 1 ? "child" : "children");
    return `${adults} ${adultLabel}${children ? ` · ${children} ${childLabel}` : ""}`;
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

  async function loadBookingExtras(booking, host) {
    if (!host) return;
    host.textContent = t("loading");
    let payload = {};
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.reference)}/payment`, { cache: "no-store" });
      payload = await response.json().catch(() => ({}));
      if (!response.ok) { host.textContent = payload.error || t("failed"); return; }
    } catch {
      host.textContent = t("failed");
      return;
    }
    host.textContent = "";
    const payments = Array.isArray(payload.payments) ? payload.payments : [];
    const notifications = Array.isArray(payload.notifications) ? payload.notifications : [];
    const grid = el("div", "ad-payment-grid");

    const payCol = el("div", "ad-payment-col");
    payCol.appendChild(el("h3", "ad-h3", t("reportPayments")));
    if (!payments.length) payCol.appendChild(el("p", "ad-muted", t("noPayments")));
    payments.forEach((payment) => {
      const line = el("div", "ad-payment-row");
      const left = el("div", "ad-payment-name");
      left.appendChild(el("b", "", `${money(payment.amount, payment.currency)} · ${paymentLabel(payment.status)}`));
      left.appendChild(el("small", "", `${payment.method || "—"} · ${fmtDateTime(payment.createdAt)}${payment.note ? ` · ${payment.note}` : ""}`));
      line.appendChild(left);
      if (payment.receiptUrl) {
        const link = el("a", "ad-link", t("viewReceipt"));
        link.href = payment.receiptUrl;
        link.target = "_blank";
        link.rel = "noopener";
        line.appendChild(link);
      }
      payCol.appendChild(line);
    });
    if (can("operator") && payments.length) {
      const form = el("form", "ad-payment-review");
      const select = el("select");
      select.setAttribute("aria-label", t("reviewPayment"));
      [["approved", "depositPaid"], ["rejected", "reject"], ["paid", "paid"], ["refunded", "refunded"], ["failed", "failed"]].forEach(([value, label]) => {
        const option = el("option", "", t(label));
        option.value = value;
        select.appendChild(option);
      });
      const amount = el("input");
      amount.type = "number";
      amount.min = "0";
      amount.step = "0.01";
      amount.placeholder = t("paidAmount");
      const note = el("input");
      note.type = "text";
      note.maxLength = 1000;
      note.placeholder = t("addNote");
      const submit = el("button", "ad-btn ad-btn-quiet", t("reviewPayment"));
      submit.type = "submit";
      const status = el("span", "ad-saved");
      form.append(select, amount, note, submit, status);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submit.disabled = true;
        status.textContent = "";
        try {
          const response = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.reference)}/payment`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              status: select.value,
              note: note.value,
              paymentId: payments[0]?.id,
              paidAmount: amount.value === "" ? undefined : Number(amount.value),
            }),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "failed");
          if (result.booking) booking.paymentStatus = result.booking.paymentStatus;
          status.textContent = t("saved");
          status.classList.add("is-ok");
          await loadBookingExtras(booking, host);
          await load();
        } catch (error) {
          status.textContent = error.message === "failed" ? t("failed") : error.message;
          status.classList.add("is-error");
        } finally {
          submit.disabled = false;
        }
      });
      payCol.appendChild(form);
    }

    const notCol = el("div", "ad-payment-col");
    notCol.appendChild(el("h3", "ad-h3", t("notifyCustomer")));
    if (!notifications.length) notCol.appendChild(el("p", "ad-muted", t("noNotifications")));
    notifications.slice(0, 8).forEach((item) => {
      const line = el("div", "ad-payment-row");
      const left = el("div", "ad-payment-name");
      const channelLabels = { email: t("emailChannel"), whatsapp: t("whatsappChannel"), telegram: t("telegramChannel"), qr: t("qrChannel"), system: t("systemChannel") };
      left.appendChild(el("b", "", `${channelLabels[item.channel] || item.channel || "system"} · ${item.status || "queued"}`));
      left.appendChild(el("small", "", `${fmtDateTime(item.createdAt)}${item.error ? ` · ${item.error}` : ""}`));
      line.appendChild(left);
      notCol.appendChild(line);
    });
    if (can("operator")) {
      const form = el("form", "ad-notify");
      const select = el("select");
      select.setAttribute("aria-label", t("channel"));
      const notifyLabels = { email: t("emailChannel"), whatsapp: t("whatsappChannel"), telegram: t("telegramChannel"), qr: t("qrChannel"), system: t("systemChannel") };
      ["email", "whatsapp", "telegram", "qr", "system"].forEach((channel) => {
        const option = el("option", "", notifyLabels[channel] || channel);
        option.value = channel;
        select.appendChild(option);
      });
      const message = el("input");
      message.type = "text";
      message.maxLength = 800;
      message.placeholder = t("message");
      const submit = el("button", "ad-btn ad-btn-quiet", t("send"));
      submit.type = "submit";
      form.append(select, message, submit);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submit.disabled = true;
        try {
          const response = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.reference)}/notify`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ channel: select.value, message: message.value }),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "failed");
          message.value = "";
          await loadBookingExtras(booking, host);
        } catch (error) {
          submit.textContent = error.message === "failed" ? t("failed") : error.message;
        } finally {
          submit.disabled = false;
          submit.textContent = t("send");
        }
      });
      notCol.appendChild(form);
    }
    grid.append(payCol, notCol);
    host.appendChild(grid);
  }

  const row = (booking) => {
    const wrap = el("article", "ad-booking");
    wrap.dataset.ref = booking.reference;
    const meta = statusMeta[booking.status] || { key: "pendingReview", label: booking.status || "Unknown", className: "pending" };

    const head = el("button", "ad-booking-head");
    head.type = "button";
    head.setAttribute("aria-expanded", "false");

    const main = el("div", "ad-booking-main");
    const refLine = el("div", "ad-ref-line");
    refLine.appendChild(el("span", "ad-ref", booking.reference));
    refLine.appendChild(el("span", `ad-badge ${meta.className}`, t(meta.key, meta.label)));
    refLine.appendChild(el("span", `ad-badge ${paymentMeta[booking.paymentStatus]?.className || "pending"}`, paymentLabel(booking.paymentStatus)));
    if (booking.kind === "trip") refLine.appendChild(el("span", "ad-kind", t("tripOnly")));
    main.appendChild(refLine);
    main.appendChild(el("p", "ad-guest", booking.guestName || t("guestName")));
    main.appendChild(el("p", "ad-sub", `${roomName(booking)} · ${stayText(booking)}`));
    head.appendChild(main);

    const right = el("div", "ad-booking-right");
    right.appendChild(el("div", "ad-price", money(booking.total, booking.currency)));
    right.appendChild(el("div", "ad-date", `${t("created")} ${fmtDateTime(booking.createdAt)}`));
    head.appendChild(right);
    wrap.appendChild(head);

    const body = el("div", "ad-booking-body");
    body.hidden = true;

    const details = el("div", "ad-details");
    details.appendChild(detail(t("guestName"), booking.guestName || "—"));
    const email = booking.guestEmail || "";
    if (email) {
      const emailLink = el("a", "", email);
      emailLink.href = `mailto:${email}`;
      details.appendChild(detail(t("email"), emailLink));
    } else {
      details.appendChild(detail(t("email"), "—"));
    }
    const phoneDigits = `${String(booking.countryCode || "").replace(/\D/g, "")}${String(booking.guestPhone || "").replace(/\D/g, "")}`;
    const phoneText = `+${String(booking.countryCode || "").replace(/\D/g, "")} ${booking.guestPhone || ""}`.trim();
    if (phoneDigits) {
      const phoneLink = el("a", "", phoneText);
      phoneLink.href = `https://wa.me/${phoneDigits}`;
      phoneLink.target = "_blank";
      phoneLink.rel = "noreferrer";
      details.appendChild(detail(t("phoneWhatsapp"), phoneLink));
    } else {
      details.appendChild(detail(t("phoneWhatsapp"), "—"));
    }
    details.appendChild(detail(t("guests"), guestsText(booking)));
    details.appendChild(detail(booking.kind === "trip" ? t("trip") : t("room"), roomName(booking)));
    details.appendChild(detail(t("stayDates"), stayText(booking)));
    details.appendChild(detail(t("total"), money(booking.total, booking.currency)));
    details.appendChild(detail(t("locale"), String(booking.locale || "—").toUpperCase()));
    details.appendChild(detail(t("paymentStatus"), paymentLabel(booking.paymentStatus)));
    if (Number(booking.depositAmount) > 0) details.appendChild(detail(t("deposit"), money(booking.depositAmount, booking.paymentCurrency || booking.currency)));
    if (Number(booking.paidAmount) > 0) details.appendChild(detail(t("paidAmount"), money(booking.paidAmount, booking.paymentCurrency || booking.currency)));
    body.appendChild(details);

    if (booking.trips?.length) {
      const tripsBox = el("div", "ad-trips");
      tripsBox.appendChild(el("div", "ad-trips-title", t("addedTrips")));
      booking.trips.forEach((trip) => {
        const tRow = el("div", "ad-trip");
        const mainTrip = el("div", "ad-trip-main");
        const key = String(trip.slug || "");
        const tripItem = tripsBySlug[key] || tripsBySlug[key.replace(/^trips\//, "")] || tripsBySlug[`trips/${key}`];
        mainTrip.appendChild(el("b", "", tripItem?.name || key.replace(/^trips\//, "") || t("trip")));
        const metaParts = [];
        if (trip.date) metaParts.push(fmtDay(trip.date));
        const persons = Number(trip.persons) || 1;
        metaParts.push(`${persons} ${t(persons === 1 ? "person" : "persons")}`);
        mainTrip.appendChild(el("span", "", metaParts.join(" · ")));
        tRow.appendChild(mainTrip);
        const lineTotal = (Number(trip.price) || 0) * persons;
        tRow.appendChild(el("span", "ad-trip-price", money(lineTotal, booking.currency)));
        tripsBox.appendChild(tRow);
      });
      body.appendChild(tripsBox);
    }

    if (booking.requests) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", `${t("guestRequest")} `));
      box.appendChild(document.createTextNode(booking.requests));
      body.appendChild(box);
    }
    if (booking.adminNote) {
      const box = el("div", "ad-note-box");
      box.appendChild(el("strong", "", `${t("internalNote")} `));
      box.appendChild(document.createTextNode(booking.adminNote));
      body.appendChild(box);
    }

    const extras = el("div", "ad-payment");
    extras.hidden = true;
    body.appendChild(extras);

    const actions = el("div", "ad-actions");
    if (can("operator")) {
      const select = el("select");
      select.setAttribute("aria-label", `${t("status")} ${booking.reference}`);
      Object.entries(statusMeta).forEach(([value, status]) => {
        const option = el("option", "", t(status.key, status.label));
        option.value = value;
        if (value === booking.status) option.selected = true;
        select.appendChild(option);
      });
      const note = el("input");
      note.type = "text";
      note.maxLength = 1000;
      note.placeholder = t("addNote");
      note.value = booking.adminNote || "";
      note.setAttribute("aria-label", `${t("addNote")} ${booking.reference}`);
      const save = el("button", "ad-btn", t("saveChanges"));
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
          allBookings = allBookings.map((item) => (item.reference === booking.reference ? { ...item, ...updated } : item));
          saved.textContent = t("saved");
          render();
          const newRow = list.querySelector(`[data-ref="${booking.reference}"]`);
          const newBody = newRow?.querySelector(".ad-booking-body");
          const newHead = newRow?.querySelector(".ad-booking-head");
          if (newBody) newBody.hidden = false;
          if (newHead) newHead.setAttribute("aria-expanded", "true");
          if (newBody) loadBookingExtras(updated, newBody.querySelector(".ad-payment"));
        } catch {
          saved.textContent = t("saveFailed");
          saved.classList.add("is-error");
        } finally {
          save.disabled = false;
        }
      });
      [select, note].forEach((control) => control.addEventListener("click", (e) => e.stopPropagation()));
      actions.append(select, note, save, saved);
    } else {
      const hint = el("div", "ad-note-box");
      hint.textContent = t("readOnly");
      actions.appendChild(hint);
    }
    body.appendChild(actions);

    head.addEventListener("click", () => {
      const open = body.hidden;
      body.hidden = !open;
      head.setAttribute("aria-expanded", String(open));
      if (open) {
        extras.hidden = false;
        loadBookingExtras(booking, extras);
      }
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
    count.textContent = `${visible.length} ${t(visible.length === 1 ? "bookingSuffixOne" : "bookingSuffix")}${allBookings.length !== visible.length ? ` ${t("of")} ${allBookings.length}` : ""}`;
    if (!visible.length) {
      const empty = el("div", "ad-empty");
      empty.appendChild(el("strong", "", t(allBookings.length ? "noMatch" : "noBookings")));
      empty.appendChild(el("p", "", t(allBookings.length ? "noMatchHint" : "newBookingsHint")));
      list.appendChild(empty);
      return;
    }
    visible.forEach((booking) => list.appendChild(row(booking)));
  }

  async function load() {
    list.setAttribute("aria-busy", "true");
    list.textContent = "";
    list.appendChild(el("div", "ad-loading", t("loadingBookings")));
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
      err.appendChild(el("strong", "", t("couldNotLoad")));
      err.appendChild(el("p", "", t("loadHint")));
      list.appendChild(err);
    } finally {
      list.removeAttribute("aria-busy");
      refresh && (refresh.disabled = false);
    }
  }

  // Tabs
  const showTab = async (name) => {
    if ((name === "audit" || name === "team" || name === "catalog") && !can("admin")) name = "bookings";
    currentTab = name;
    tabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.adTab === name));
    views.forEach((view) => { view.hidden = view.dataset.adView !== name; });
    if (name === "audit") await loadAudit();
    if (name === "team") await loadTeam();
    if (name === "catalog") await loadCatalog();
    if (name === "reports") await loadReports();
    if (name === "profile") await loadProfile();
  };
  tabs.forEach(t => t.addEventListener("click", () => showTab(t.dataset.adTab)));

  const profileForm = document.getElementById("ad-profile-form");
  const profileMsg = document.getElementById("ad-profile-msg");
  const avatarPreview = document.getElementById("ad-avatar-preview");
  const avatarFile = document.getElementById("ad-avatar-file");
  async function loadProfile() {
    if (!profileForm) return;
    profileMsg.textContent = t("loading");
    const r = await fetch("/api/admin/profile", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    const profile = p.profile || {};
    profileForm.fullName.value = profile.full_name || profile.fullName || "";
    profileForm.email.value = profile.email || "";
    profileForm.phone.value = profile.phone || "";
    profileForm.role.value = profile.role || "";
    avatarPreview.src = profile.avatar_url || profile.avatarUrl || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Crect width='100%25' height='100%25' fill='%23e7e2da'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-size='28' fill='%236b6577'%3EA%3C/text%3E%3C/svg%3E";
    profileMsg.textContent = "";
  }
  avatarFile?.addEventListener("change", async () => {
    const file = avatarFile.files?.[0];
    if (!file) return;
    profileMsg.textContent = t("uploadingAvatar");
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/admin/profile/avatar", { method: "POST", body: fd });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { profileMsg.textContent = p.error || t("uploadFailed"); return; }
    avatarPreview.src = p.avatarUrl; profileMsg.textContent = t("avatarUpdated");
  });
  profileForm?.addEventListener("submit", async (e) => {
    e.preventDefault(); profileMsg.textContent = t("saving");
    const r = await fetch("/api/admin/profile", { method: "PATCH", headers: {"content-type":"application/json"}, body: JSON.stringify({ fullName: profileForm.fullName.value, phone: profileForm.phone.value }) });
    const p = await r.json().catch(()=>({}));
    profileMsg.textContent = r.ok ? t("saved") : (p.error || t("saveFailed"));
  });

  const auditList = document.getElementById("ad-audit-list");
  async function loadAudit() {
    if (!auditList) return;
    auditList.textContent = t("loading");
    const r = await fetch("/api/admin/audit", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { auditList.textContent = p.error || "Failed to load audit log."; return; }
    const table = el("table", "ad-table");
    table.innerHTML = `<thead><tr><th>${t("time")}</th><th>${t("actor")}</th><th>${t("action")}</th><th>${t("entity")}</th><th>${t("metadata")}</th></tr></thead>`;
    const tb = document.createElement("tbody");
    (p.logs||[]).forEach(l => {
      const tr = document.createElement("tr");
      const md = JSON.stringify(l.metadata || {}).slice(0, 140);
      [fmtDateTime(l.created_at), l.actor_email || "—", l.action || "—", `${l.entity_type||""} ${l.entity_id||""}`.trim() || "—", md].forEach(v => { const td=document.createElement("td"); td.textContent=String(v); tr.appendChild(td); });
      tb.appendChild(tr);
    });
    table.appendChild(tb); auditList.textContent = ""; auditList.appendChild(table);
  }
  document.getElementById("ad-audit-refresh")?.addEventListener("click", loadAudit);

  const teamList = document.getElementById("ad-team-list");
  const inviteList = document.getElementById("ad-invite-list");
  const inviteForm = document.getElementById("ad-invite-form");
  const inviteMsg = document.getElementById("ad-invite-msg");
  const inviteResult = document.getElementById("ad-invite-result");
  async function loadCatalog() {
    const roomsEl = document.getElementById("ad-catalog-rooms");
    const tripsEl = document.getElementById("ad-catalog-trips");
    if (!roomsEl || !tripsEl) return;
    roomsEl.textContent = t("loading"); tripsEl.textContent = t("loading");
    const r = await fetch("/api/admin/catalog", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { roomsEl.textContent = p.error || t("failed"); tripsEl.textContent = p.error || t("failed"); return; }
    const render = (items, kind, host) => {
      host.textContent = "";
      const table = el("table","ad-table");
      table.innerHTML = `<thead><tr><th>${t("slug")}</th><th>${t("price")}</th><th>${t("sort")}</th><th>${t("inv")}</th><th>${t("blockedDates")}</th><th>${t("active")}</th><th>${t("action")}</th></tr></thead>`;
      const tb = document.createElement("tbody");
      (items||[]).forEach(item => {
        const tr = document.createElement("tr");
        const price = document.createElement("input"); price.type="number"; price.step="0.01"; price.min="0"; price.value = String(item.price ?? 0); price.className="ad-input-inline";
        const sort = document.createElement("input"); sort.type="number"; sort.step="1"; sort.min="0"; sort.value = String(item.sort_order ?? item.sortOrder ?? 0); sort.className="ad-input-inline";
        const inv = document.createElement("input"); inv.type="number"; inv.step="1"; inv.min="0"; inv.max="1"; inv.value = String(item.inventory ?? 1); inv.className="ad-input-inline";
        const blocked = document.createElement("input"); blocked.type="text"; blocked.placeholder="2026-12-01,2026-12-02"; blocked.value = Array.isArray(item.blocked_dates||item.blockedDates) ? (item.blocked_dates||item.blockedDates).join(",") : ""; blocked.className="ad-input-inline";
        const active = document.createElement("input"); active.type="checkbox"; active.checked = !!item.active;
        const save = document.createElement("button"); save.className="ad-btn ad-btn-quiet"; save.type="button"; save.textContent=t("save");
        save.addEventListener("click", async ()=>{
          save.disabled=true;
          const blockedDates = blocked.value.split(",").map(x=>x.trim()).filter(Boolean);
          const rr = await fetch("/api/admin/catalog", { method:"PATCH", headers:{"content-type":"application/json"}, body: JSON.stringify({ slug:item.slug, kind, price:Number(price.value), sortOrder:Number(sort.value), inventory:Number(inv.value), blockedDates, active:active.checked }) });
          save.disabled=false;
          if(!rr.ok){ const e=await rr.json().catch(()=>({})); alert(e.error||t("saveFailed")); } else { save.textContent=t("savedShort"); setTimeout(()=>save.textContent=t("save"),1200); }
        });
        [item.slug, price, sort, inv, blocked, active, save].forEach(c=>{ const td=document.createElement("td"); if(c instanceof Node) td.appendChild(c); else td.textContent=String(c); tr.appendChild(td); });
        tb.appendChild(tr);
      });
      table.appendChild(tb); host.appendChild(table);
    };
    render(p.rooms, "room", roomsEl);
    render(p.trips, "trip", tripsEl);
  }
  document.getElementById("ad-catalog-refresh")?.addEventListener("click", loadCatalog);
  const importBtn = document.getElementById("ad-catalog-import");
  const importFile = document.getElementById("ad-catalog-import-file");
  importBtn?.addEventListener("click", () => importFile?.click());
  importFile?.addEventListener("change", async () => {
    const file = importFile.files?.[0]; if (!file) return;
    try {
      const body = JSON.parse(await file.text());
      const r = await fetch("/api/admin/catalog/import", { method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify(body) });
      const p = await r.json().catch(()=>({}));
      alert(r.ok ? `${t("imported")} ${p.imported||0}` : (p.error||t("importFailed")));
      if (r.ok) await loadCatalog();
    } catch { alert(t("invalidJson")); }
    importFile.value = "";
  });

  const buildTable = (headers, rows) => {
    const table = el("table", "ad-table");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    headers.forEach((label) => headRow.appendChild(el("th", "", label)));
    thead.appendChild(headRow);
    const tbody = document.createElement("tbody");
    rows.forEach((cells) => {
      const tr = document.createElement("tr");
      cells.forEach((value) => {
        const td = document.createElement("td");
        if (value instanceof Node) td.appendChild(value);
        else td.textContent = value == null || value === "" ? "—" : String(value);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    return table;
  };

  async function loadReports() {
    const bookingsEl = document.getElementById("ad-report-bookings");
    if (!bookingsEl) return;
    const slots = ["ad-report-bookings", "ad-report-revenue", "ad-report-paid", "ad-report-outstanding"];
    slots.forEach((id) => { const node = document.getElementById(id); if (node) node.textContent = "…"; });
    const hosts = ["ad-report-upcoming", "ad-report-rooms", "ad-report-payments"];
    hosts.forEach((id) => { const node = document.getElementById(id); if (node) node.textContent = t("loading"); });
    try {
      const response = await fetch("/api/admin/reports", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "failed");
      bookingsEl.textContent = String(payload.totals?.bookings ?? 0);
      const revenueEl = document.getElementById("ad-report-revenue");
      const paidEl = document.getElementById("ad-report-paid");
      const outstandingEl = document.getElementById("ad-report-outstanding");
      if (revenueEl) revenueEl.textContent = money(payload.totals?.revenue || 0, "USD");
      if (paidEl) paidEl.textContent = money(payload.totals?.paid || 0, "USD");
      if (outstandingEl) outstandingEl.textContent = money(payload.totals?.outstanding || 0, "USD");
      const upcoming = payload.upcoming?.bookings || [];
      const rooms = payload.topRooms || [];
      const payments = Object.entries(payload.paymentsByStatus || {});
      const upcomingHost = document.getElementById("ad-report-upcoming");
      if (upcomingHost) {
        upcomingHost.textContent = "";
        if (!upcoming.length) upcomingHost.appendChild(el("p", "ad-muted", t("reportsEmpty")));
        else upcomingHost.appendChild(buildTable(
          [t("reference"), t("guestName"), t("room"), t("stayDates"), t("paymentStatus"), t("status")],
          upcoming.map((booking) => [booking.reference, booking.guestName || "—", roomName(booking), stayText(booking), paymentLabel(booking.paymentStatus), t(statusMeta[booking.status]?.key || "pendingReview")])
        ));
      }
      const roomsHost = document.getElementById("ad-report-rooms");
      if (roomsHost) {
        roomsHost.textContent = "";
        if (!rooms.length) roomsHost.appendChild(el("p", "ad-muted", t("reportsEmpty")));
        else roomsHost.appendChild(buildTable([t("room"), t("reportBookings")], rooms.map((item) => [roomName({ kind: "room", slug: item.slug }), item.count])));
      }
      const paymentsHost = document.getElementById("ad-report-payments");
      if (paymentsHost) {
        paymentsHost.textContent = "";
        if (!payments.length) paymentsHost.appendChild(el("p", "ad-muted", t("reportsEmpty")));
        else paymentsHost.appendChild(buildTable([t("paymentStatus"), t("reportBookings")], payments.map(([status, count]) => [status, count])));
      }
    } catch (error) {
      hosts.forEach((id) => { const node = document.getElementById(id); if (node) node.textContent = error.message === "failed" ? t("failed") : error.message; });
    }
  }
  document.getElementById("ad-reports-refresh")?.addEventListener("click", loadReports);

  async function loadTeam() {
    if (!teamList) return;
    teamList.textContent = t("loading");
    const r = await fetch("/api/admin/team", { cache: "no-store" });
    const p = await r.json().catch(()=>({}));
    if (!r.ok) { teamList.textContent = p.error || t("failed"); return; }
    const table = el("table", "ad-table");
    table.innerHTML = `<thead><tr><th>${t("name")}</th><th>${t("email")}</th><th>${t("role")}</th><th>${t("active")}</th><th>${t("telegram")}</th><th>${t("action")}</th></tr></thead>`;
    const tb = document.createElement("tbody");
    (p.members||[]).forEach(m => {
      const tr = document.createElement("tr");
      const roleSel = document.createElement("select");
      ["viewer","operator","admin","owner"].forEach(role => { const o=document.createElement("option"); o.value=role; o.textContent=t(role === "admin" ? "adminRole" : role); if(m.role===role) o.selected=true; roleSel.appendChild(o); });
      const active = document.createElement("input"); active.type="checkbox"; active.checked=!!m.is_active;
      const save = document.createElement("button"); save.className="ad-btn ad-btn-quiet"; save.type="button"; save.textContent=t("save");
      save.addEventListener("click", async ()=>{ save.disabled=true; const rr = await fetch(`/api/admin/team/${encodeURIComponent(m.user_id)}`, { method:"PATCH", headers:{"content-type":"application/json"}, body: JSON.stringify({ role: roleSel.value, isActive: active.checked }) }); save.disabled=false; if(!rr.ok) alert(t("saveFailed")); else loadTeam(); });
      [m.full_name||"—", m.email||"—", roleSel, active, m.telegram_chat_id?t("telegramLinked"):t("notLinked"), save].forEach(c=>{ const td=document.createElement("td"); if(c instanceof Node) td.appendChild(c); else td.textContent=String(c); tr.appendChild(td); });
      tb.appendChild(tr);
    });
    table.appendChild(tb); teamList.textContent=""; teamList.appendChild(table);

    inviteList.textContent = "";
    const it = el("table","ad-table"); it.innerHTML=`<thead><tr><th>${t("email")}</th><th>${t("role")}</th><th>${t("expires")}</th><th>${t("status")}</th><th>${t("action")}</th></tr></thead>`;
    const itb=document.createElement("tbody");
    (p.invites||[]).forEach(inv => {
      const tr=document.createElement("tr");
      const del=document.createElement("button"); del.className="ad-btn ad-btn-quiet"; del.type="button"; del.textContent=t("delete");
      del.addEventListener("click", async ()=>{ await fetch(`/api/admin/invites/${encodeURIComponent(inv.id)}`, { method:"DELETE" }); loadTeam(); });
      const status = inv.accepted_at ? t("accepted") : (new Date(inv.expires_at).getTime()<Date.now()?t("expired"):t("statusPending"));
      [inv.email||"—", inv.role, fmtDateTime(inv.expires_at), status, del].forEach(c=>{ const td=document.createElement("td"); if(c instanceof Node) td.appendChild(c); else td.textContent=String(c); tr.appendChild(td); });
      itb.appendChild(tr);
    });
    it.appendChild(itb); inviteList.appendChild(it);
  }
  document.getElementById("ad-team-refresh")?.addEventListener("click", loadTeam);
  inviteForm?.addEventListener("submit", async (e)=>{
    e.preventDefault(); inviteMsg.textContent=t("creating"); inviteResult.hidden=true; inviteResult.textContent="";
    const body = { fullName: inviteForm.fullName.value, email: inviteForm.email.value, phone: inviteForm.phone.value, role: inviteForm.role.value };
    const r = await fetch('/api/admin/team', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body) });
    const p = await r.json().catch(()=>({}));
    if(!r.ok){ inviteMsg.textContent=p.error||t("failed"); return; }
    inviteMsg.textContent=t("inviteCreated"); inviteResult.hidden=false;
    inviteResult.innerHTML = `<strong>${t("inviteLink")}</strong><br><a href="${p.inviteUrl}" target="_blank" rel="noreferrer">${p.inviteUrl}</a>`;
    const copy = el('button','ad-btn ad-btn-quiet',t("copyLink")); copy.type='button'; copy.style.marginLeft='8px'; copy.addEventListener('click',()=>navigator.clipboard?.writeText(p.inviteUrl));
    inviteResult.appendChild(copy); inviteForm.reset(); loadTeam();
  });

  filter?.addEventListener("change", render);
  search?.addEventListener("input", render);
  refresh?.addEventListener("click", load);
  logout?.addEventListener("click", async () => { await fetch("/api/admin/logout", { method: "POST" }); window.location.reload(); });
  load();
})();
