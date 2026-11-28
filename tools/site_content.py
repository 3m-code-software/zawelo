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

    # No Zawelo TikTok account was supplied; drop the reference account's link.
    body = re.sub(
        r'<a href="https://www\.tiktok\.com/@grandkushhub"[^>]*>[\s\S]*?</a>',
        "",
        body,
    )
    # The inline SVG logo uses two <text> nodes; keep the Nubian visual but rename it.
    body = re.sub(r"(<text[^>]*>)كوش(</text>)", r"\1زاولو\2", body)
    return body
