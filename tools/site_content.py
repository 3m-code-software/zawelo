"""Shared reference-cleaning rules for every generated page."""
import json
import os
import re
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_contact():
    with open(os.path.join(ROOT, "config", "contact.json"), encoding="utf-8") as f:
        return json.load(f)


def replacement_list(contact):
    # Brand first, then contact details. Order matters for the phone prefixes.
    return [
        ("فندق جراند كوش", "زاولو"),
        ("جراند كوش", "زاولو"),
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


def clean_body(html, contact):
    body = re.search(r"<body[^>]*>([\s\S]*?)</body>", html).group(1)
    body = re.sub(r"<script\b[^>]*>[\s\S]*?</script>", "", body, flags=re.I)
    body = re.sub(r"<next-route-announcer[\s\S]*?</next-route-announcer>", "", body, flags=re.I)
    body = re.sub(r"<!--[\s\S]*?-->", "", body)

    for old, new in replacement_list(contact):
        body = body.replace(old, new)

    # No Zawelo TikTok account was supplied; drop the reference account's link.
    body = re.sub(
        r'<a href="https://www\.tiktok\.com/@grandkushhub"[^>]*>[\s\S]*?</a>',
        "",
        body,
    )
    # The inline SVG logo uses two <text> nodes; keep the Nubian visual but rename it.
    body = re.sub(r"(<text[^>]*>)كوش(</text>)", r"\1زاولو\2", body)
    return body
