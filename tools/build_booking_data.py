"""Generate the client booking catalogue and the server-side price table.

The catalogue is parsed from the already-generated locale modules so room and
trip names stay in sync with the visible site. `npm run build:locales` calls
this module after writing lib/locales/*.js.
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCALES = ("ar", "en", "fr", "de", "es", "it", "ru", "zh")

LABELS = {
    "ar": {
        "dates": "التواريخ", "room": "الغرفة", "trips": "الرحلات", "details": "بياناتك", "review": "المراجعة",
        "findRooms": "اعرض الغرف المتاحة", "continue": "متابعة", "back": "رجوع", "send": "إرسال طلب الحجز",
        "chooseRoom": "اختر غرفتك", "noRoom": "بدون غرفة — رحلة فقط", "perNight": "/ ليلة",
        "perPerson": "/ للشخص", "nights": "ليالي", "adults": "بالغون", "children": "أطفال",
        "roomSelected": "الغرفة المختارة", "fullName": "الاسم الكامل", "email": "البريد الإلكتروني",
        "phone": "رقم الهاتف / واتساب", "requests": "طلبات خاصة (اختياري)",
        "requestsPh": "أخبرنا بأي ملاحظات عن إقامتك...", "summary": "ملخص حجزك", "total": "الإجمالي",
        "noPrepay": "لا دفع مسبق — ادفع في الفندق", "successTitle": "تم استلام طلب الحجز",
        "successBody": "رقم حجزك أدناه. سيتواصل معك فريق زاولو للتأكيد عبر البريد أو واتساب.",
        "reference": "رقم الحجز", "status": "الحالة", "pending": "قيد المراجعة", "confirmed": "مؤكد",
        "cancelled": "ملغي", "rejected": "مرفوض", "manage": "إدارة حجزي", "myBookings": "حجوزاتي", "whatsapp": "أرسل على واتساب",
        "cancelRequest": "إلغاء الحجز", "cancelConfirm": "هل تريد إلغاء هذا الحجز؟",
        "notFound": "لم نعثر على حجز بهذا الرقم وهذا البريد.", "invalid": "يرجى إدخال الاسم والبريد ورقم الهاتف بشكل صحيح.",
        "loading": "جارٍ الإرسال...", "error": "تعذر إكمال الطلب. حاول مرة أخرى.", "tripDate": "تاريخ الرحلة",
        "persons": "الأشخاص", "skipTrips": "بدون رحلات إضافية", "yourBooking": "حجزك", "findBooking": "ابحث عن حجزي",
        "cancelOk": "تم إلغاء الحجز.", "reserved": "محجوز", "available": "متاح", "tripOnly": "رحلة فقط",
    },
    "en": {
        "dates": "Dates", "room": "Room", "trips": "Trips", "details": "Your details", "review": "Review",
        "findRooms": "Find available rooms", "continue": "Continue", "back": "Back", "send": "Send booking request",
        "chooseRoom": "Choose your room", "noRoom": "No room — trip only", "perNight": "/ night",
        "perPerson": "/ person", "nights": "nights", "adults": "adults", "children": "children",
        "roomSelected": "Selected room", "fullName": "Full name", "email": "Email", "phone": "Phone / WhatsApp",
        "requests": "Special requests (optional)", "requestsPh": "Tell us anything about your stay...",
        "summary": "Your booking summary", "total": "Total", "noPrepay": "No prepayment — pay at the hotel",
        "successTitle": "Booking request received", "successBody": "Your reference is below. Our team will confirm by email or WhatsApp.",
        "reference": "Booking reference", "status": "Status", "pending": "Pending", "confirmed": "Confirmed",
        "cancelled": "Cancelled", "rejected": "Rejected", "manage": "Manage my booking", "myBookings": "My bookings", "whatsapp": "Message us on WhatsApp",
        "cancelRequest": "Cancel booking", "cancelConfirm": "Do you want to cancel this booking?",
        "notFound": "No booking found with that reference and email.", "invalid": "Please enter your name, a valid email and phone number.",
        "loading": "Sending...", "error": "Something went wrong. Please try again.", "tripDate": "Trip date",
        "persons": "Persons", "skipTrips": "No extra trips", "yourBooking": "Your booking", "findBooking": "Find my booking",
        "cancelOk": "Booking cancelled.", "reserved": "Booked", "available": "Available", "tripOnly": "Trip only",
    },
    "fr": {
        "dates": "Dates", "room": "Chambre", "trips": "Excursions", "details": "Vos coordonnées", "review": "Récapitulatif",
        "findRooms": "Voir les chambres", "continue": "Continuer", "back": "Retour", "send": "Envoyer la demande",
        "chooseRoom": "Choisissez votre chambre", "noRoom": "Sans chambre — excursion seule", "perNight": "/ nuit",
        "perPerson": "/ personne", "nights": "nuits", "adults": "adultes", "children": "enfants",
        "roomSelected": "Chambre choisie", "fullName": "Nom complet", "email": "E-mail", "phone": "Téléphone / WhatsApp",
        "requests": "Demandes particulières (facultatif)", "requestsPh": "Dites-nous tout sur votre séjour...",
        "summary": "Récapitulatif de votre réservation", "total": "Total", "noPrepay": "Sans acompte — paiement à l'hôtel",
        "successTitle": "Demande reçue", "successBody": "Votre référence ci-dessous. Notre équipe confirmera par e-mail ou WhatsApp.",
        "reference": "Référence", "status": "Statut", "pending": "En attente", "confirmed": "Confirmée",
        "cancelled": "Annulée", "rejected": "Refusée", "manage": "Gérer ma réservation", "myBookings": "Mes réservations", "whatsapp": "Écrivez-nous sur WhatsApp",
        "cancelRequest": "Annuler la réservation", "cancelConfirm": "Voulez-vous annuler cette réservation ?",
        "notFound": "Aucune réservation trouvée avec cette référence et cet e-mail.", "invalid": "Saisissez votre nom, un e-mail et un téléphone valides.",
        "loading": "Envoi...", "error": "Une erreur est survenue. Réessayez.", "tripDate": "Date de l'excursion",
        "persons": "Personnes", "skipTrips": "Aucune excursion", "yourBooking": "Votre réservation", "findBooking": "Trouver ma réservation",
        "cancelOk": "Réservation annulée.", "reserved": "Réservé", "available": "Disponible", "tripOnly": "Excursion seule",
    },
    "de": {
        "dates": "Daten", "room": "Zimmer", "trips": "Ausflüge", "details": "Ihre Daten", "review": "Prüfen",
        "findRooms": "Verfügbare Zimmer", "continue": "Weiter", "back": "Zurück", "send": "Anfrage senden",
        "chooseRoom": "Wählen Sie Ihr Zimmer", "noRoom": "Ohne Zimmer — nur Ausflug", "perNight": "/ Nacht",
        "perPerson": "/ Person", "nights": "Nächte", "adults": "Erwachsene", "children": "Kinder",
        "roomSelected": "Gewähltes Zimmer", "fullName": "Vollständiger Name", "email": "E-Mail", "phone": "Telefon / WhatsApp",
        "requests": "Besondere Wünsche (optional)", "requestsPh": "Teilen Sie uns etwas zu Ihrem Aufenthalt mit...",
        "summary": "Zusammenfassung Ihrer Buchung", "total": "Gesamt", "noPrepay": "Keine Vorauszahlung — Zahlung im Hotel",
        "successTitle": "Buchungsanfrage erhalten", "successBody": "Ihre Referenz finden Sie unten. Wir bestätigen per E-Mail oder WhatsApp.",
        "reference": "Buchungsnummer", "status": "Status", "pending": "In Prüfung", "confirmed": "Bestätigt",
        "cancelled": "Storniert", "rejected": "Abgelehnt", "manage": "Meine Buchung verwalten", "myBookings": "Meine Buchungen", "whatsapp": "Schreiben Sie uns auf WhatsApp",
        "cancelRequest": "Buchung stornieren", "cancelConfirm": "Möchten Sie diese Buchung stornieren?",
        "notFound": "Keine Buchung mit dieser Nummer und E-Mail gefunden.", "invalid": "Bitte Name, gültige E-Mail und Telefonnummer eingeben.",
        "loading": "Wird gesendet...", "error": "Fehler beim Senden. Bitte erneut versuchen.", "tripDate": "Ausflugsdatum",
        "persons": "Personen", "skipTrips": "Keine Ausflüge", "yourBooking": "Ihre Buchung", "findBooking": "Buchung finden",
        "cancelOk": "Buchung storniert.", "reserved": "Belegt", "available": "Verfügbar", "tripOnly": "Nur Ausflug",
    },
    "es": {
        "dates": "Fechas", "room": "Habitación", "trips": "Excursiones", "details": "Tus datos", "review": "Revisar",
        "findRooms": "Ver habitaciones", "continue": "Continuar", "back": "Volver", "send": "Enviar solicitud",
        "chooseRoom": "Elige tu habitación", "noRoom": "Sin habitación — solo excursión", "perNight": "/ noche",
        "perPerson": "/ persona", "nights": "noches", "adults": "adultos", "children": "niños",
        "roomSelected": "Habitación elegida", "fullName": "Nombre completo", "email": "Correo", "phone": "Teléfono / WhatsApp",
        "requests": "Peticiones especiales (opcional)", "requestsPh": "Cuéntanos algo sobre tu estancia...",
        "summary": "Resumen de tu reserva", "total": "Total", "noPrepay": "Sin anticipo — paga en el hotel",
        "successTitle": "Solicitud recibida", "successBody": "Tu referencia está abajo. Confirmaremos por correo o WhatsApp.",
        "reference": "Referencia", "status": "Estado", "pending": "Pendiente", "confirmed": "Confirmada",
        "cancelled": "Cancelada", "rejected": "Rechazada", "manage": "Gestionar mi reserva", "myBookings": "Mis reservas", "whatsapp": "Escríbenos por WhatsApp",
        "cancelRequest": "Cancelar reserva", "cancelConfirm": "¿Quieres cancelar esta reserva?",
        "notFound": "No encontramos ninguna reserva con esa referencia y correo.", "invalid": "Introduce nombre, correo y teléfono válidos.",
        "loading": "Enviando...", "error": "Algo ha fallado. Inténtalo de nuevo.", "tripDate": "Fecha de la excursión",
        "persons": "Personas", "skipTrips": "Sin excursiones", "yourBooking": "Tu reserva", "findBooking": "Buscar mi reserva",
        "cancelOk": "Reserva cancelada.", "reserved": "Ocupado", "available": "Disponible", "tripOnly": "Solo excursión",
    },
    "it": {
        "dates": "Date", "room": "Camera", "trips": "Escursioni", "details": "I tuoi dati", "review": "Rivedi",
        "findRooms": "Mostra le camere", "continue": "Continua", "back": "Indietro", "send": "Invia richiesta",
        "chooseRoom": "Scegli la tua camera", "noRoom": "Senza camera — solo escursione", "perNight": "/ notte",
        "perPerson": "/ persona", "nights": "notti", "adults": "adulti", "children": "bambini",
        "roomSelected": "Camera scelta", "fullName": "Nome completo", "email": "E-mail", "phone": "Telefono / WhatsApp",
        "requests": "Richieste speciali (facoltativo)", "requestsPh": "Raccontaci qualcosa sul tuo soggiorno...",
        "summary": "Riepilogo della prenotazione", "total": "Totale", "noPrepay": "Nessun acconto — paghi in hotel",
        "successTitle": "Richiesta ricevuta", "successBody": "Il tuo codice è qui sotto. Confermeremo via e-mail o WhatsApp.",
        "reference": "Codice prenotazione", "status": "Stato", "pending": "In attesa", "confirmed": "Confermata",
        "cancelled": "Cancellata", "rejected": "Rifiutata", "manage": "Gestisci la mia prenotazione", "myBookings": "Le mie prenotazioni", "whatsapp": "Scrivici su WhatsApp",
        "cancelRequest": "Cancella prenotazione", "cancelConfirm": "Vuoi cancellare questa prenotazione?",
        "notFound": "Nessuna prenotazione trovata con questo codice e questa e-mail.", "invalid": "Inserisci nome, e-mail e telefono validi.",
        "loading": "Invio...", "error": "Si è verificato un errore. Riprova.", "tripDate": "Data dell'escursione",
        "persons": "Persone", "skipTrips": "Nessuna escursione", "yourBooking": "La tua prenotazione", "findBooking": "Trova la mia prenotazione",
        "cancelOk": "Prenotazione cancellata.", "reserved": "Occupato", "available": "Disponibile", "tripOnly": "Solo escursione",
    },
    "ru": {
        "dates": "Даты", "room": "Номер", "trips": "Экскурсии", "details": "Ваши данные", "review": "Проверка",
        "findRooms": "Показать номера", "continue": "Далее", "back": "Назад", "send": "Отправить заявку",
        "chooseRoom": "Выберите номер", "noRoom": "Без номера — только экскурсия", "perNight": "/ ночь",
        "perPerson": "/ человека", "nights": "ночей", "adults": "взрослые", "children": "дети",
        "roomSelected": "Выбранный номер", "fullName": "Полное имя", "email": "Электронная почта", "phone": "Телефон / WhatsApp",
        "requests": "Особые пожелания (необязательно)", "requestsPh": "Расскажите что-нибудь о вашем проживании...",
        "summary": "Ваша бронь", "total": "Итого", "noPrepay": "Без предоплаты — оплата в отеле",
        "successTitle": "Заявка получена", "successBody": "Ваш номер брониBelow. Мы подтвердим его по электронной почте или в WhatsApp.",
        "reference": "Номер брони", "status": "Статус", "pending": "На рассмотрении", "confirmed": "Подтверждена",
        "cancelled": "Отменена", "rejected": "Отклонена", "manage": "Управление бронированием", "myBookings": "Мои бронирования", "whatsapp": "Написать в WhatsApp",
        "cancelRequest": "Отменить бронь", "cancelConfirm": "Отменить эту бронь?",
        "notFound": "Бронь с таким номером и адресом не найдена.", "invalid": "Укажите имя, корректный e-mail и телефон.",
        "loading": "Отправка...", "error": "Ошибка. Попробуйте ещё раз.", "tripDate": "Дата экскурсии",
        "persons": "Человек", "skipTrips": "Без экскурсий", "yourBooking": "Ваша бронь", "findBooking": "Найти мою бронь",
        "cancelOk": "Бронь отменена.", "reserved": "Занято", "available": "Свободно", "tripOnly": "Только экскурсия",
    },
    "zh": {
        "dates": "日期", "room": "客房", "trips": "行程", "details": "您的资料", "review": "确认",
        "findRooms": "查看可订客房", "continue": "继续", "back": "返回", "send": "提交预订申请",
        "chooseRoom": "选择客房", "noRoom": "不订房 — 仅行程", "perNight": "/ 晚", "perPerson": "/ 人",
        "nights": "晚", "adults": "成人", "children": "儿童", "roomSelected": "已选客房",
        "fullName": "姓名", "email": "电子邮箱", "phone": "电话 / WhatsApp", "requests": "特殊要求（选填）",
        "requestsPh": "告诉我们您入住的任何需求...", "summary": "预订摘要", "total": "合计",
        "noPrepay": "无需预付 — 到店付款", "successTitle": "已收到预订申请", "successBody": "您的预订编号如下。我们将通过邮件或 WhatsApp 与您确认。",
        "reference": "预订编号", "status": "状态", "pending": "待确认", "confirmed": "已确认", "cancelled": "已取消",
        "rejected": "已拒绝", "manage": "管理我的预订", "myBookings": "我的预订", "whatsapp": "通过 WhatsApp 联系我们", "cancelRequest": "取消预订",
        "cancelConfirm": "确定要取消此预订吗？", "notFound": "未找到与该编号和邮箱匹配的预订。",
        "invalid": "请填写姓名、有效邮箱和电话号码。", "loading": "提交中...", "error": "出错了，请重试。",
        "tripDate": "行程日期", "persons": "人数", "skipTrips": "不增加行程", "yourBooking": "您的预订",
        "findBooking": "查找我的预订", "cancelOk": "预订已取消。", "reserved": "已订", "available": "可订", "tripOnly": "仅行程",
    },
}
LABELS["ru"]["successBody"] = "Ваш номер брони указан ниже. Мы подтвердим его по электронной почте или в WhatsApp."

INVALID_DATES = {
    "ar": "يرجى اختيار تاريخ وصول وتاريخ مغادرة صحيحين، بحيث تكون المغادرة بعد الوصول.",
    "en": "Please choose a valid check-in and check-out date, with check-out after check-in.",
    "fr": "Choisissez des dates d'arrivée et de départ valides, le départ après l'arrivée.",
    "de": "Bitte gültige An- und Abreisedaten wählen, die Abreise nach der Anreise.",
    "es": "Elige fechas de entrada y salida válidas, con la salida después de la entrada.",
    "it": "Scegli date di arrivo e partenza valide, con la partenza dopo l'arrivo.",
    "ru": "Выберите корректные даты заезда и выезда: выезд должен быть позже заезда.",
    "zh": "请选择有效的入住和退房日期，退房须晚于入住。",
}
for _locale, _message in INVALID_DATES.items():
    LABELS[_locale]["invalidDates"] = _message


def _locale_data(locale):
    s = open(os.path.join(ROOT, "lib", "locales", locale + ".js"), encoding="utf-8").read()
    return json.loads(s[s.index("export default ") + 15:].strip().rstrip(";"))


def _digits(value):
    match = re.search(r"\d[\d,]*(?:\.\d+)?", value or "")
    if not match:
        return None
    return float(match.group(0).replace(",", ""))


def _rooms(markup, locale):
    rooms = []
    seen = set()
    for article in re.findall(r'<article class="rcard\b.*?</article>', markup, re.S):
        link = re.search(r'href="/' + locale + r'/rooms/([^"%]+)"', article)
        name = re.search(r'<a class="rc-link"[^>]*>(.*?)</a>', article, re.S)
        price = re.search(r'<span class="rc-price">.*?<b>([^<]*)</b>', article, re.S)
        if not (link and name and price):
            continue
        slug = link.group(1)
        if slug in seen:
            continue
        seen.add(slug)
        rooms.append({
            "slug": "rooms/" + slug,
            "name": html.unescape(re.sub(r"<[^>]+>", "", name.group(1))).strip(),
            "price": _digits(html.unescape(price.group(1))),
        })
    return rooms


def _trips(markup, locale):
    trips = []
    seen = set()
    for anchor in re.findall(r'<a\b[^>]*class="tcard\b[^>]*>.*?</a>', markup, re.S):
        link = re.search(r'href="/' + locale + r'/trips/([^"%]+)"', anchor)
        name = re.search(r"<h3>(.*?)</h3>", anchor, re.S)
        price = re.search(r'<span class="price">.*?<b>([^<]*)</b>', anchor, re.S)
        if not (link and name and price):
            continue
        slug = link.group(1)
        if slug in seen:
            continue
        seen.add(slug)
        trips.append({
            "slug": "trips/" + slug,
            "name": html.unescape(re.sub(r"<[^>]+>", "", name.group(1))).strip(),
            "price": _digits(html.unescape(price.group(1))),
        })
    return trips


def build():
    catalogue = {"labels": LABELS, "rooms": {}, "trips": {}}
    pricing = {"rooms": {}, "trips": {}}
    for locale in LOCALES:
        pages = _locale_data(locale)
        catalogue["rooms"][locale] = _rooms(pages["rooms"]["markup"], locale)
        catalogue["trips"][locale] = _trips(pages["trips"]["markup"], locale)

    english = _locale_data("en")
    for item in _rooms(english["rooms"]["markup"], "en"):
        if item["price"] is not None:
            pricing["rooms"][item["slug"]] = item["price"]
    for item in _trips(english["trips"]["markup"], "en"):
        if item["price"] is not None:
            pricing["trips"][item["slug"]] = item["price"]

    public = os.path.join(ROOT, "public")
    os.makedirs(public, exist_ok=True)
    with open(os.path.join(public, "booking-data.js"), "w", encoding="utf-8") as f:
        f.write("// Generated from lib/locales/ by tools/build_booking_data.py. Do not edit by hand.\n")
        f.write("window.ZAWELO_BOOKING_DATA = " + json.dumps(catalogue, ensure_ascii=False) + ";\n")
    with open(os.path.join(ROOT, "lib", "pricing.json"), "w", encoding="utf-8") as f:
        f.write(json.dumps(pricing, ensure_ascii=False, indent=2) + "\n")
    print("booking data:", len(pricing["rooms"]), "rooms,", len(pricing["trips"]), "trips")


if __name__ == "__main__":
    build()
