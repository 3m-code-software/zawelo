"""Shared reference-cleaning rules for every generated page and locale."""
import json
import os
import re
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

LOCALES = ["ar", "en", "fr", "de", "es", "it", "ru", "zh"]
DIRS = {locale: ("rtl" if locale == "ar" else "ltr") for locale in LOCALES}

# The reference keeps its old address in every language. These are the exact
# source strings, mapped to Zawelo's real address in the same language.
ADDRESSES = {
    "en": ("Building 1, Bishr Al-Khattab St., Old Pyramids Gardens, Giza, Egypt",
           "5-26 Mohamed Salem St., El-Talabia El-Kablia, Giza"),
    "fr": ("Immeuble 1, rue Bishr Al-Khattab, Old Pyramids Gardens, Gizeh, Égypte",
           "5-26 rue Mohamed Salem, El-Talabia El-Kablia, Gizeh"),
    "de": ("Gebäude 1, Bishr-Al-Khattab-Straße, Old Pyramids Gardens, Gizeh, Ägypten",
           "5-26 Mohamed-Salem-Straße, El-Talabia El-Kablia, Gizeh"),
    "es": ("Edificio 1, calle Bishr Al-Khattab, Old Pyramids Gardens, Guiza, Egipto",
           "Calle Mohamed Salem 5-26, El-Talabia El-Kablia, Guiza"),
    "it": ("Edificio 1, via Bishr Al-Khattab, Old Pyramids Gardens, Giza, Egitto",
           "Via Mohamed Salem 5-26, El-Talabia El-Kablia, Giza"),
    "ru": ("Здание 1, ул. Бишр аль-Хаттаб, Old Pyramids Gardens, Гиза, Египет",
           "ул. Мохаммед Салем, 5-26, Таблия аль-Каблия, Гиза"),
    "zh": ("埃及吉萨 Old Pyramids Gardens，Bishr Al-Khattab 街 1 号楼",
           "埃及吉萨塔勒比亚区穆罕默德·萨利姆街 5-26 号"),
}

HEADINGS = {
    "en": ("In Old Pyramids Gardens, Giza", "In Talbia, Giza"),
    "fr": ("À Old Pyramids Gardens, Gizeh", "À Talbia, Gizeh"),
    "de": ("In Old Pyramids Gardens, Gizeh", "In Talbia, Gizeh"),
    "es": ("En Old Pyramids Gardens, Guiza", "En Talbia, Guiza"),
    "it": ("A Old Pyramids Gardens, Giza", "A Talbia, Giza"),
    "ru": ("В районе Old Pyramids Gardens, Гиза", "В районе Таблия, Гиза"),
    "zh": ("位于吉萨 Old Pyramids Gardens", "位于吉萨塔勒比亚"),
}

WA_MESSAGES = {
    "ar": "مرحباً زاولو! لدي استفسار.",
    "en": "Hello Zawelo! I have a question.",
    "fr": "Bonjour Zawelo ! J'ai une question.",
    "de": "Hallo Zawelo! Ich habe eine Frage.",
    "es": "¡Hola, Zawelo! Tengo una pregunta.",
    "it": "Buongiorno Zawelo! Ho una domanda.",
    "ru": "Здравствуйте, Zawelo! У меня есть вопрос.",
    "zh": "您好，Zawelo！我有一个问题。",
}

# Exact Zawelo taglines. The Arabic and English strings are fixed by the brief;
# the remaining locales are direct translations used for metadata and footers.
TAGLINES = {
    "ar": "زاولو — احجز مكانك بسهولة.",
    "en": "Zawelo — Book your next stay.",
    "fr": "Zawelo — Réservez votre prochain séjour.",
    "de": "Zawelo — Buchen Sie Ihren nächsten Aufenthalt.",
    "es": "Zawelo — Reserva tu próxima estancia.",
    "it": "Zawelo — Prenota il tuo prossimo soggiorno.",
    "ru": "Zawelo — Забронируйте следующий отдых.",
    "zh": "Zawelo — 轻松预订您的下一次入住。",
}

# Client-rendered booking summary labels. The reference builds these with its
# translation catalog; only the singular/dual forms and the generic plural stem
# are needed to reproduce the default and stepped values.
NIGHT_LABELS = {
    "ar": {"1": "ليلة", "2": "ليلتان", "word": "ليالي"},
    "en": {"1": "1 night", "2": "2 nights", "word": "nights"},
    "fr": {"1": "1 nuit", "2": "2 nuits", "word": "nuits"},
    "de": {"1": "1 Nacht", "2": "2 Nächte", "word": "Nächte"},
    "es": {"1": "1 noche", "2": "2 noches", "word": "noches"},
    "it": {"1": "1 notte", "2": "2 notti", "word": "notti"},
    "ru": {"1": "1 ночь", "2": "2 ночи", "word": "ночей"},
    "zh": {"1": "1 晚", "2": "2 晚", "word": "晚"},
}

# Client-rendered room booking summary labels, captured from the reference.
BOOKING_LABELS = {
    "ar": {"total": "الإجمالي", "note": "إلغاء مجاني · بدون دفع مسبق — ادفع في الفندق", "money": "ar"},
    "en": {"total": "Total", "note": "Free cancellation · No prepayment — pay at the hotel", "money": "en"},
    "fr": {"total": "Total", "note": "Annulation gratuite · Sans prépaiement — payez à l'hôtel", "money": "fr"},
    "de": {"total": "Gesamt", "note": "Kostenlose Stornierung · Keine Vorauszahlung – Zahlung im Hotel", "money": "de"},
    "es": {"total": "Total", "note": "Cancelación gratuita · Sin prepago: paga en el hotel", "money": "es"},
    "it": {"total": "Totale", "note": "Cancellazione gratuita · Nessun pagamento anticipato — paghi in hotel", "money": "it"},
    "ru": {"total": "Итого", "note": "Бесплатная отмена · Без предоплаты — оплата в отеле", "money": "ru"},
    "zh": {"total": "总价", "note": "免费取消 · 无需预付——到店付款", "money": "zh"},
}

# Client-rendered availability calendar strings, captured from the localized
# reference pages. Weekday/month names come from Intl at runtime.
CAL_LABELS = {
    "ar": {"prev": "الشهر السابق", "next": "الشهر التالي", "free": "متاح", "booked": "محجوز", "selected": "تواريخك", "hint": "اختر يوم الوصول ثم يوم المغادرة.", "pick": "الآن اختر يوم المغادرة.", "continue": "متابعة"},
    "en": {"prev": "Previous month", "next": "Next month", "free": "Available", "booked": "Booked", "selected": "Your dates", "hint": "Tap your check-in day, then your check-out day.", "pick": "Now choose your check-out day.", "continue": "Continue"},
    "fr": {"prev": "Mois précédent", "next": "Mois suivant", "free": "Disponible", "booked": "Réservé", "selected": "Vos dates", "hint": "Touchez votre jour d'arrivée, puis votre jour de départ.", "pick": "Choisissez maintenant votre jour de départ.", "continue": "Continuer"},
    "de": {"prev": "Vorheriger Monat", "next": "Nächster Monat", "free": "Verfügbar", "booked": "Belegt", "selected": "Ihre Daten", "hint": "Tippen Sie auf Ihren Anreisetag und dann auf Ihren Abreisetag.", "pick": "Wählen Sie jetzt Ihren Abreisetag.", "continue": "Weiter"},
    "es": {"prev": "Mes anterior", "next": "Mes siguiente", "free": "Disponible", "booked": "Reservado", "selected": "Sus fechas", "hint": "Pulse su día de llegada y luego su día de salida.", "pick": "Ahora elija su día de salida.", "continue": "Continuar"},
    "it": {"prev": "Mese precedente", "next": "Mese successivo", "free": "Disponibile", "booked": "Prenotato", "selected": "Le Sue date", "hint": "Tocchi il giorno di arrivo, poi il giorno di partenza.", "pick": "Ora scelga il giorno di partenza.", "continue": "Continua"},
    "ru": {"prev": "Предыдущий месяц", "next": "Следующий месяц", "free": "Свободно", "booked": "Занято", "selected": "Ваши даты", "hint": "Выберите день заезда, а затем день выезда.", "pick": "Теперь выберите день выезда.", "continue": "Продолжить"},
    "zh": {"prev": "上个月", "next": "下个月", "free": "可订", "booked": "已订", "selected": "您的日期", "hint": "先点选入住日期，再点选退房日期。", "pick": "现在请选择退房日期。", "continue": "继续"},
}

# The reference's longer address wraps to more lines on its location sections.
# Reserve that exact slot so the shorter Zawelo address keeps the same geometry.
LOC_INFO_MIN = {
    "ar": {"home": 682.9375, "about": 682.9375, "contact": 623.5375},
    "en": {"home": 674.0875, "about": 674.0875, "contact": 626.575},
    "fr": {"home": 674.0875, "about": 674.0875, "contact": 674.0875},
    "de": {"home": 674.0875, "about": 674.0875, "contact": 626.575},
    "es": {"home": 674.0875, "about": 674.0875, "contact": 626.575},
    "it": {"home": 674.0875, "about": 674.0875, "contact": 626.575},
    "ru": {"home": 721.6, "about": 674.0875, "contact": 674.0875},
    "zh": {"home": 766.05, "about": 766.05, "contact": 651.65},
}

# Rebranding "Grand Kush Hotel" to the shorter "Zawelo" loses one wrapped line
# in the first timeline item of these localized trip pages. Reserve that slot.
TRIP_TIMELINE_MIN = {
    "fr": 84.0999984741211,
    "de": 84.0999984741211,
    "es": 84.0999984741211,
}

# Footer tagline in the source HTML for each locale, before rebranding.
FOOTER_TAGLINES = {
    "ar": "روح نوبية، وإطلالة على الأهرامات، وعلى بعد خطوات من المتحف المصري الكبير.",
    "en": "Nubian soul. Pyramid views. Steps from the Grand Egyptian Museum.",
    "fr": "L&#x27;âme nubienne. Vue sur les Pyramides. À deux pas du Grand Musée égyptien.",
    "de": "Nubische Seele. Blick auf die Pyramiden. Nur Schritte vom Großen Ägyptischen Museum.",
    "es": "Alma nubia. Vistas a las Pirámides. A pasos del Gran Museo Egipcio.",
    "it": "Anima nubiana. Vista sulle Piramidi. A pochi passi dal Grande Museo Egizio.",
    "ru": "Нубийская душа. Вид на пирамиды. В двух шагах от Большого Египетского музея.",
    "zh": "努比亚灵魂，金字塔景观，距大埃及博物馆仅几步之遥。",
}


def load_contact():
    with open(os.path.join(ROOT, "config", "contact.json"), encoding="utf-8") as f:
        return json.load(f)


def replacement_list(contact):
    # Brand first, then contact details. Order matters for the phone prefixes.
    return [
        ("فندق جراند كوش", "زاولو"),
        ("جراند كوش", "زاولو"),
        ("Grand Kush Hotel", "Zawelo"),
        ("Grand Kush", "Zawelo"),
        ("KUSH HOTEL", "ZAWELO"),
        ("روح نوبية، وإطلالة على الأهرامات، وعلى بعد خطوات من المتحف المصري الكبير.",
         "زاولو — احجز مكانك بسهولة."),
        ("booking@grandkush-eg.com", contact["email"]),
        ("+20 114 127 6822", contact["phoneDisplay"]),
        ("+20 109 506 5630", contact["phoneDisplay"]),
        ("01007175214", contact["phoneDisplay"]),
        ("+201141276822", contact["phoneIntl"]),
        ("+201095065630", contact["phoneIntl"]),
        ("201141276822", contact["whatsapp"]),
        ("https://www.facebook.com/profile.php?id=61595691232687", contact["facebook"]),
        ("%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20%D9%81%D9%86%D8%AF%D9%82%20%D8%AC%D8%B1%D8%A7%D9%86%D8%AF%20%D9%83%D9%88%D8%B4!%20%D9%84%D8%AF%D9%8A%20%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1.",
         quote(contact["whatsappMessage"])),
        ("مبنى 1، شارع بشر الخطاب، حدائق الأهرام القديمة، الجيزة، مصر", contact["addressDisplay"]),
        ("في حدائق الأهرام القديمة، الجيزة", contact["areaHeading"]),
        ("حدائق الأهرام القديمة، الجيزة", "الطالبية، الجيزة"),
        ("https://www.google.com/maps/search/?api=1&amp;query=Old+Pyramids+Gardens+Giza",
         contact["mapsUrl"]),
        ("https://maps.google.com/maps?q=Grand%20Egyptian%20Museum%20Giza&amp;z=15&amp;output=embed",
         contact["mapsEmbed"]),
    ]


def clean_body(html, contact, locale="ar"):
    body = re.search(r"<body[^>]*>([\s\S]*?)</body>", html).group(1)
    body = re.sub(r"<script\b[^>]*>[\s\S]*?</script>", "", body, flags=re.I)
    body = re.sub(r"<next-route-announcer[\s\S]*?</next-route-announcer>", "", body, flags=re.I)
    body = re.sub(r"<!--[\s\S]*?-->", "", body)

    for old, new in replacement_list(contact):
        body = body.replace(old, new)

    # Localized address and location heading.
    if locale in ADDRESSES:
        old_addr, new_addr = ADDRESSES[locale]
        body = body.replace(old_addr, new_addr)
    if locale in HEADINGS:
        old_heading, new_heading = HEADINGS[locale]
        body = body.replace(old_heading, new_heading)
    # Some detail pages use the bare neighbourhood name without the heading's
    # leading preposition; replace any leftovers with Zawelo's neighbourhood.
    if locale != "ar":
        body = body.replace("Old Pyramids Gardens", "Talbia")

    # Footer tagline: keep the reference's visual slot, replace the wording.
    old_tagline = FOOTER_TAGLINES.get(locale, FOOTER_TAGLINES["ar"])
    body = body.replace(old_tagline, TAGLINES.get(locale, TAGLINES["ar"]))

    # Localized WhatsApp greeting: the reference encodes a different sentence
    # per language, so replace the whole query value after the number fix.
    message = WA_MESSAGES.get(locale, WA_MESSAGES["ar"])
    pattern = r"(https://wa\.me/" + re.escape(contact["whatsapp"]) + r"\?text=)[^\"&<>\\]+"
    body = re.sub(pattern, lambda m: m.group(1) + quote(message), body)

    # The reference adds its rooftop video to the first hero slide after mount.
    # Keep the hydrated state in the static copy so the hero geometry matches.
    if 'class="hs-slide is-on"' in body and "/videos/hero/hero-rooftop-v4.mp4" not in body:
        video = ('<video class="hs-video is-ready" src="/videos/hero/hero-rooftop-v4.mp4" '
                 'loop="" playsinline="" preload="auto" autoplay="" aria-hidden="true" '
                 'tabindex="-1" disablepictureinpicture=""></video>')
        body = re.sub(r'(<div class="hs-media"><img\b[^>]*>)', r"\1" + video, body, count=1)

    # No Zawelo TikTok account was supplied; drop the reference account's link.
    body = re.sub(
        r'<a href="https://www\.tiktok\.com/@grandkushhub"[^>]*>[\s\S]*?</a>',
        "",
        body,
    )
    # The inline SVG logo uses two <text> nodes; keep the Nubian visual but rename it.
    body = re.sub(r"(<text[^>]*>)كوش(</text>)", r"\1زاولو\2", body)
    return body
